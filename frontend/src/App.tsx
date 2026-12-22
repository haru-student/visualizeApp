import { useEffect, useState } from 'react'
import { CodeEditor } from './components/CodeEditor'
import { UploadScreen } from './components/UploadScreen'
import { DiagramView } from './components/DiagramView'
import type { AnalysisResult, SourceLineRange } from './models/diagram'
import { sampleCode } from './models/sampleCode'

function App() {
  const [showEditor, setShowEditor] = useState(true)
  const [showVisual, setShowVisual] = useState(true)
  const [code, setCode] = useState('')
  const [analysis, setAnalysis] = useState<{ code: string; result: AnalysisResult } | null>(null)
  const [highlightedRange, setHighlightedRange] = useState<SourceLineRange>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!code.trim()) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setBusy(true)
      setError('')
      try {
        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Analysis failed')
        const data: AnalysisResult = await response.json()
        if (!controller.signal.aborted) {
          setAnalysis({ code, result: data })
          setHighlightedRange(undefined)
        }
      } catch {
        if (!controller.signal.aborted) setError('処理に失敗しました。')
      } finally {
        if (!controller.signal.aborted) setBusy(false)
      }
    }, 1000)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [code])

  function changeCode(value: string) {
    setCode(value)
    setError('')
    setBusy(false)
    setHighlightedRange(undefined)
    if (!value.trim()) setAnalysis(null)
  }

  async function upload(file: File) {
    try {
      changeCode(await file.text())
    } catch {
      setError('処理に失敗しました。')
    }
  }

  const result = analysis?.result
  const showDiagram = result && result.callGraph.nodes.length > 0
  const syncEditor = showEditor && showVisual && showDiagram && analysis?.code === code

  return (
    <div className="flex h-full w-full flex-col px-4 py-3">
      <main className="flex min-h-0 w-full flex-1 flex-col">
        <div className="hidden md:flex md:gap-4" aria-label="表示設定">
          <div className="inline-flex items-center gap-2 leading-6">
            <input className="size-4 accent-blue-600" type="checkbox" id="toggleEditor" checked={showEditor} onChange={event => setShowEditor(event.target.checked)} aria-controls="editor-col" />
            <label htmlFor="toggleEditor">エディターを表示</label>
          </div>
          <div className="inline-flex items-center gap-2 leading-6">
            <input className="size-4 accent-blue-600" type="checkbox" id="toggleVisual" checked={showVisual} onChange={event => setShowVisual(event.target.checked)} aria-controls="visual-col" />
            <label htmlFor="toggleVisual">可視化図を表示</label>
          </div>
        </div>
        <div className="flex min-h-0 flex-1">
          <section id="editor-col" aria-label="コードエディター" className={`hidden min-h-0 min-w-0 p-2 ${showEditor ? 'md:block' : ''} ${showVisual ? 'md:w-1/3' : 'md:w-full'}`}>
            <div id="code-editor" className="h-full w-full">
              <CodeEditor code={code} onChange={changeCode}
                highlightedRange={syncEditor ? highlightedRange : undefined} />
            </div>
          </section>
          <section id="visual-col" aria-label="コードの可視化" className={`relative min-h-0 min-w-0 w-full overflow-hidden p-2 ${showVisual ? '' : 'md:hidden'} ${showEditor ? 'md:w-2/3' : 'md:w-full'}`}>
            {showDiagram
              ? <DiagramView result={result} onHighlight={setHighlightedRange} />
              : <UploadScreen busy={busy} onUpload={file => void upload(file)} onSample={() => changeCode(sampleCode)} />}
            {error && <span role="alert" className="absolute bottom-3 left-3 bg-white/90 text-sm text-red-700">{error}</span>}
          </section>
        </div>
      </main>
    </div>
  )
}

export default App
