using Microsoft.AspNetCore.Mvc;
using visualizeApp.Models.Analysis;
using visualizeApp.Services;

namespace visualizeApp.Controllers;

/// <summary>C#コードを解析し、コールグラフとメソッドごとのPADを返すAPIです。</summary>
[ApiController]
[Route("api/analyze")]
public sealed class AnalysisController(AnalysisService analysis) : ControllerBase
{
    /// <summary>受信したコードの解析結果を、サーバーに保存せずに返します。</summary>
    [HttpPost]
    public ActionResult<AnalysisResult> Analyze([FromBody] AnalyzeRequest request, CancellationToken cancellationToken)
    {
        try
        {
            return Ok(analysis.Analyze(request.Code, cancellationToken));
        }
        catch (ArgumentException)
        {
            return UnprocessableEntity(new { message = "処理に失敗しました。" });
        }
    }
}
