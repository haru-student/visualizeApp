import { useState } from 'react'

interface UploadScreenProps {
  busy: boolean
  onUpload: (file: File) => void
  onSample: () => void
}

const buttonStyle = 'cursor-pointer rounded border border-blue-600 bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700 disabled:opacity-50'

export function UploadScreen({ busy, onUpload, onSample }: UploadScreenProps) {
  const [file, setFile] = useState<File | null>(null)
  return <div id="uploadSection" className="h-full">
    <div className="flex h-full items-center justify-center">
      <div className="text-center">
        <h3 className="mb-4 text-2xl leading-tight font-medium md:text-[1.75rem]" id="uploadMessage">
          <span className="hidden md:inline">コードを書くか、csファイルをアップロードしてください</span>
          <span className="md:hidden">csファイルをアップロードしてください</span>
        </h3>
        <form id="uploadForm" onSubmit={event => { event.preventDefault(); if (file) onUpload(file) }}>
          <input className="max-w-full" type="file" id="csFile" name="csFile" accept=".cs" required aria-label="C# ファイルを選択" disabled={busy} onChange={event => setFile(event.target.files?.[0] ?? null)} />{' '}
          <button type="submit" className={buttonStyle} id="uploadButton" disabled={busy}>アップロード</button>
        </form>
        <h3 className="mt-12 mb-4 text-2xl leading-tight font-medium md:text-[1.75rem]">下のボタンを押下することで動作確認も可能です</h3>
        <button type="button" className={buttonStyle} id="sampleButton" disabled={busy} onClick={onSample}>サンプルコード</button>
      </div>
    </div>
  </div>
}
