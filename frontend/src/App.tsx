import { useState } from 'react'
import { CodeEditor } from './components/CodeEditor'
import { UploadScreen } from './components/UploadScreen'

function App() {
  const [showEditor, setShowEditor] = useState(true)
  const [showVisual, setShowVisual] = useState(true)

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
              <CodeEditor />
            </div>
          </section>
          <section id="visual-col" aria-label="コードの可視化" className={`min-h-0 min-w-0 w-full overflow-hidden p-2 ${showVisual ? '' : 'md:hidden'} ${showEditor ? 'md:w-2/3' : 'md:w-full'}`}>
            <UploadScreen />
          </section>
        </div>
      </main>
    </div>
  )
}

export default App
