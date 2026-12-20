import Editor, { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor/editor.api.js'
import 'monaco-editor/languages/definitions/csharp/register.js'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'

// Monacoをローカルに同梱し、外部CDNからの読み込みを不要にする。
self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })

interface CodeEditorProps {
  code: string
  onChange: (code: string) => void
}

export function CodeEditor({ code, onChange }: CodeEditorProps) {
  return <Editor
    language="csharp"
    theme="vs-dark"
    value={code}
    onChange={value => onChange(value ?? '')}
    loading={<div className="editor-loading" role="status">エディターを読み込んでいます…</div>}
    options={{
      automaticLayout: true,
    }}
  />
}
