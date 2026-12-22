import Editor, { loader } from '@monaco-editor/react'
import { useEffect, useState } from 'react'
import * as monaco from 'monaco-editor/editor/editor.api.js'
import 'monaco-editor/languages/definitions/csharp/register.js'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import type { SourceLineRange } from '../models/diagram'

// Monacoをローカルに同梱し、外部CDNからの読み込みを不要にする。
self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })

interface CodeEditorProps {
  code: string
  onChange: (code: string) => void
  highlightedRange?: SourceLineRange
}

export function CodeEditor({ code, onChange, highlightedRange }: CodeEditorProps) {
  const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor>()

  useEffect(() => {
    const model = editor?.getModel()
    if (!editor || !model || !highlightedRange) return

    const { startLine, endLine } = highlightedRange
    if (!Number.isInteger(startLine) || !Number.isInteger(endLine) ||
      startLine < 1 || startLine > endLine || endLine > model.getLineCount()) return

    const decorations = editor.createDecorationsCollection([{
      range: new monaco.Range(startLine, 1, endLine, model.getLineMaxColumn(endLine)),
      options: { isWholeLine: true, className: 'highlight-line' },
    }])
    return () => decorations.clear()
  }, [editor, highlightedRange])

  return <Editor
    language="csharp"
    theme="vs-dark"
    value={code}
    onMount={instance => setEditor(instance)}
    onChange={value => onChange(value ?? '')}
    loading={<div className="editor-loading" role="status">エディターを読み込んでいます…</div>}
    options={{
      automaticLayout: true,
    }}
  />
}
