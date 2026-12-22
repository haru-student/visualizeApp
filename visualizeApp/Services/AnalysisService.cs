using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Operations;
using visualizeApp.Models.Analysis;

namespace visualizeApp.Services;

/// <summary>C#コードからコールグラフとPADを生成します。</summary>
public sealed class AnalysisService
{
    private static readonly Lazy<MetadataReference[]> References = new(() =>
        ((string?)AppContext.GetData("TRUSTED_PLATFORM_ASSEMBLIES") ?? "")
            .Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Select(path => MetadataReference.CreateFromFile(path))
            .ToArray<MetadataReference>());

    /// <summary>コードを検証し、メソッドの呼び出し関係とPADを返します。</summary>
    /// <exception cref="ArgumentException">コードが空白、またはコンパイルエラーがある場合。</exception>
    public AnalysisResult Analyze(string code, CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(code);

        var tree = CSharpSyntaxTree.ParseText(code, cancellationToken: cancellationToken);
        var compilation = CSharpCompilation.Create("Analysis", [tree], References.Value,
            new CSharpCompilationOptions(OutputKind.DynamicallyLinkedLibrary));
        if (compilation.GetDiagnostics(cancellationToken).Any(d => d.Severity == DiagnosticSeverity.Error))
            throw new ArgumentException("処理に失敗しました。", nameof(code));

        var model = compilation.GetSemanticModel(tree);
        var methods = new Dictionary<string, (MethodDeclarationSyntax Syntax, MethodResult Data)>(StringComparer.Ordinal);
        var calls = new List<CallEdgeResult>();

        // 後方の宣言や再帰呼び出しも解決できるよう、先に全メソッドを登録する。
        foreach (var syntax in tree.GetRoot(cancellationToken).DescendantNodes().OfType<MethodDeclarationSyntax>())
        {
            if (model.GetDeclaredSymbol(syntax, cancellationToken) is not IMethodSymbol symbol) continue;
            var id = MethodId(symbol);
            var data = new MethodResult(id,
                symbol.ContainingType.ToDisplayString(), symbol.Name, symbol.Name,
                symbol.Parameters.Select(p => new ParameterResult(p.Name, p.Type.ToDisplayString())).ToArray());
            if (!methods.ContainsKey(id) || syntax.Body != null || syntax.ExpressionBody != null)
                methods[id] = (syntax, data);
        }

        var pads = new List<PadResult>();
        foreach (var entry in methods.Values)
        {
            cancellationToken.ThrowIfCancellationRequested();
            pads.Add(BuildPad(entry.Data.Id, entry.Syntax, model, methods.Keys, calls, cancellationToken));
        }
        return new AnalysisResult(new CallGraphResult(methods.Values.Select(m => m.Data).ToArray(), calls), pads);
    }

    /// <summary>元のメソッド定義から、オーバーロードを区別できる宣言IDを取得します。</summary>
    private static string MethodId(IMethodSymbol symbol)
    {
        var definition = (symbol.ReducedFrom ?? symbol).OriginalDefinition;
        return definition.GetDocumentationCommentId()
            ?? throw new InvalidOperationException("メソッドの宣言IDを取得できませんでした。");
    }

    /// <summary>対象コード内のメソッド呼び出しと実引数を記録します。</summary>
    private static List<string> RecordCalls(SyntaxNode scope, string sourceId, string padNodeId,
        SemanticModel model, ICollection<string> methodIds, List<CallEdgeResult> calls, CancellationToken cancellationToken)
    {
        var targets = new List<string>();
        // ラムダやローカル関数の本体を、その宣言時の呼び出しとして数えない。
        var invocations = scope.DescendantNodesAndSelf(n => ReferenceEquals(n, scope)
                || n is not AnonymousFunctionExpressionSyntax and not LocalFunctionStatementSyntax)
            .OfType<InvocationExpressionSyntax>();
        foreach (var invocation in invocations)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (model.GetOperation(invocation, cancellationToken) is not IInvocationOperation operation) continue;
            var targetId = (operation.TargetMethod.ReducedFrom ?? operation.TargetMethod)
                .OriginalDefinition.GetDocumentationCommentId();
            if (targetId == null || !methodIds.Contains(targetId)) continue;
            var arguments = new List<CallArgumentResult>();
            foreach (var argument in invocation.ArgumentList.Arguments)
            {
                var bound = model.GetOperation(argument, cancellationToken) as IArgumentOperation
                    ?? operation.Arguments.FirstOrDefault(a => a.Syntax.Span.Contains(argument.Span)
                        || a.Value.Syntax.Span.Contains(argument.Expression.Span));
                var parameter = bound?.Parameter;
                if (parameter == null)
                    throw new InvalidOperationException("呼び出しの引数に対応する仮引数を解決できませんでした。");
                arguments.Add(new CallArgumentResult(parameter.Name, argument.Expression.ToString()));
            }
            calls.Add(new CallEdgeResult($"call:{sourceId}:{invocation.SpanStart}", sourceId, targetId,
                padNodeId, arguments));
            targets.Add(targetId);
        }
        return targets;
    }

    /// <summary>メソッド内の文を、通常処理・条件分岐・反復のノードに変換します。</summary>
    private static PadResult BuildPad(string methodId, MethodDeclarationSyntax method, SemanticModel model,
        ICollection<string> methodIds, List<CallEdgeResult> calls, CancellationToken cancellationToken)
    {
        var nodes = new List<PadNodeResult>();
        var edges = new List<PadEdgeResult>();

        if (method.Body != null)
            BuildSequence(method.Body.Statements);
        else if (method.ExpressionBody != null)
        {
            var expression = method.ExpressionBody.Expression;
            AddNode(expression, "normal", expression.ToString(), [expression]);
        }

        return new PadResult(methodId, nodes, edges);

        (string EntryId, string? ExitId)? BuildSequence(IEnumerable<StatementSyntax> statements)
        {
            string? first = null;
            string? previous = null;
            foreach (var statement in statements)
            {
                var sequence = BuildStatement(statement);
                if (sequence == null) continue;
                first ??= sequence.Value.EntryId;
                if (previous != null) Connect(previous, sequence.Value.EntryId, "next");
                previous = sequence.Value.ExitId;
                // returnなどの後に、通常の継続線は引かない。
                if (previous == null) break;
            }
            return first == null ? null : (first, previous);
        }

        (string EntryId, string? ExitId)? BuildStatement(StatementSyntax statement)
        {
            cancellationToken.ThrowIfCancellationRequested();
            if (statement is BlockSyntax block) return BuildSequence(block.Statements);
            if (statement is LocalFunctionStatementSyntax) return null;
            if (statement is IfStatementSyntax condition)
            {
                var node = AddNode(condition, "if", condition.Condition.ToString(), [condition.Condition]);
                ConnectBody(node.Id, condition.Statement, "true");
                if (condition.Else != null) ConnectBody(node.Id, condition.Else.Statement, "false");
                return (node.Id, node.Id);
            }
            if (statement is ForStatementSyntax forLoop)
            {
                var initialization = forLoop.Declaration?.ToString()
                    ?? string.Join(", ", forLoop.Initializers);
                var loopLabel = $"{initialization};\n{forLoop.Condition};\n{string.Join(", ", forLoop.Incrementors)}";
                var header = forLoop.ChildNodes().Where(n => !ReferenceEquals(n, forLoop.Statement));
                return BuildLoop(forLoop, loopLabel, forLoop.Statement, false, header);
            }
            if (statement is WhileStatementSyntax whileLoop)
                return BuildLoop(whileLoop, whileLoop.Condition.ToString(), whileLoop.Statement, false, [whileLoop.Condition]);
            if (statement is DoStatementSyntax doLoop)
                return BuildLoop(doLoop, doLoop.Condition.ToString(), doLoop.Statement, true, [doLoop.Condition]);
            if (statement is ForEachStatementSyntax eachLoop)
                return BuildLoop(eachLoop, $"{eachLoop.Type} {eachLoop.Identifier} in {eachLoop.Expression}",
                    eachLoop.Statement, false, [eachLoop.Expression]);

            var label = statement is ExpressionStatementSyntax expression
                ? expression.Expression.ToString() : statement.ToString();
            var normal = AddNode(statement, "normal", label, [statement]);
            return (normal.Id,
                statement is ReturnStatementSyntax or ThrowStatementSyntax or BreakStatementSyntax or ContinueStatementSyntax
                    ? null : normal.Id);
        }

        (string EntryId, string? ExitId) BuildLoop(SyntaxNode syntax, string label, StatementSyntax body,
            bool isDoWhile, IEnumerable<SyntaxNode> header)
        {
            var node = AddNode(syntax, "loop", label, header, isDoWhile);
            ConnectBody(node.Id, body, "body");
            return (node.Id, node.Id);
        }

        PadNodeResult AddNode(SyntaxNode syntax, string type, string label,
            IEnumerable<SyntaxNode> callScopes, bool? isDoWhile = null)
        {
            var id = $"pad:{methodId}:{syntax.SpanStart}";
            var targets = callScopes.SelectMany(scope =>
                RecordCalls(scope, methodId, id, model, methodIds, calls, cancellationToken)).ToArray();
            var lineSpan = syntax.GetLocation().GetLineSpan();
            var node = new PadNodeResult(id, type, label,
                lineSpan.StartLinePosition.Line + 1, lineSpan.EndLinePosition.Line + 1)
            {
                IsDoWhile = isDoWhile,
                CallTargetId = type == "normal" && targets.Length == 1 ? targets[0] : null
            };
            nodes.Add(node);
            return node;
        }

        void ConnectBody(string sourceId, StatementSyntax body, string branch)
        {
            var sequence = BuildStatement(body);
            if (sequence != null) Connect(sourceId, sequence.Value.EntryId, branch);
        }

        void Connect(string sourceId, string targetId, string branch) =>
            edges.Add(new PadEdgeResult($"pad-edge:{sourceId}:{branch}:{targetId}", sourceId, targetId, branch));
    }
}
