using System.ComponentModel.DataAnnotations;

namespace visualizeApp.Models.Analysis;

/// <summary>コード解析APIに送信する入力データです。</summary>
public sealed class AnalyzeRequest
{
    /// <summary>単一ファイルとして解析するC#ソースコード。</summary>
    [Required]
    public string Code { get; init; } = "";
}
