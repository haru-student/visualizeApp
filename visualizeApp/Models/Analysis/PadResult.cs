using System.Text.Json.Serialization;

namespace visualizeApp.Models.Analysis;

/// <summary>1つのメソッドに所属するPADを表します。</summary>
public sealed record PadResult(string MethodId, IReadOnlyList<PadNodeResult> Nodes,
    IReadOnlyList<PadEdgeResult> Edges);

/// <summary>PAD内の通常処理（normal）、条件分岐（if）、反復（loop）を表します。</summary>
public sealed record PadNodeResult(string Id, string Type, string Label, int LineNumber, int EndLineNumber)
{
    /// <summary>通常処理内の対象メソッド呼び出しが1件の場合、その呼び出し先ID。</summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? CallTargetId { get; init; }

    /// <summary>後判定ならtrue、前判定ならfalse。反復以外はnull。</summary>
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public bool? IsDoWhile { get; init; }
}

/// <summary>PADの構造上の接続。分岐種別はnext、true、false、bodyです。</summary>
public sealed record PadEdgeResult(string Id, string SourceId, string TargetId, string Branch);
