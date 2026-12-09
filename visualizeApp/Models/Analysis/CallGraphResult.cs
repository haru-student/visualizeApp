namespace visualizeApp.Models.Analysis;

/// <summary>解析対象内のメソッドと、それらの呼び出し関係を表します。</summary>
public sealed record CallGraphResult(IReadOnlyList<MethodResult> Nodes, IReadOnlyList<CallEdgeResult> Edges);

/// <summary>コールグラフのノードとなるメソッドを表します。</summary>
public sealed record MethodResult(string Id, string ClassName, string MethodName, string Label,
    IReadOnlyList<ParameterResult> Parameters);

/// <summary>メソッドの仮引数を表します。</summary>
public sealed record ParameterResult(string Name, string Type);

/// <summary>ソース内の呼び出し箇所ごとに生成されるコールグラフの接続です。</summary>
public sealed record CallEdgeResult(string Id, string SourceId, string TargetId, string PadNodeId,
    IReadOnlyList<CallArgumentResult> Arguments);

/// <summary>実引数の式の文字列と、対応する仮引数名を表します。</summary>
public sealed record CallArgumentResult(string ParameterName, string Value);
