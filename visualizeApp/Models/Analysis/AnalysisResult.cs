namespace visualizeApp.Models.Analysis;

/// <summary>コールグラフとメソッドごとのPADをまとめた解析結果です。</summary>
public sealed record AnalysisResult(CallGraphResult CallGraph, IReadOnlyList<PadResult> PadDiagrams);
