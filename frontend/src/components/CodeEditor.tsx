import Editor, { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor/editor.api.js'
import 'monaco-editor/languages/definitions/csharp/register.js'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'

// Bundle Monaco locally instead of loading it from an external CDN.
self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })

export function CodeEditor() {
  return <Editor
    language="csharp"
    theme="vs-dark"
    defaultValue=""
    loading={<div className="editor-loading" role="status">エディターを読み込んでいます…</div>}
    options={{
      automaticLayout: true,
    }}
  />
}
