export function UploadScreen() {
  return (
    <div id="uploadSection" className="h-full overflow-auto">
      <div className="flex min-h-full items-center justify-center">
        <div className="text-center">
          <h3 className="mb-4 text-2xl leading-tight font-medium md:text-[1.75rem]" id="uploadMessage">
            <span className="hidden md:inline">コードを書くかファイルをアップロードしてください</span>
            <span className="md:hidden">csファイルをアップロードしてください</span>
          </h3>
          <div id="uploadForm">
                    <input className="max-w-full file:mr-1 file:rounded-sm file:border file:border-gray-500 file:bg-gray-100 file:px-1 file:py-px" type="file" id="csFile" name="csFile" accept=".cs" aria-label="C# ファイルを選択" />{' '}
                    <button type="button" className="cursor-pointer rounded border border-blue-600 bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500" id="uploadButton">アップロード</button>
          </div>
          <h3 className="mt-12 mb-4 text-2xl leading-tight font-medium md:text-[1.75rem]">下のボタンを押下することで動作確認も可能です</h3>
          <button type="button" className="cursor-pointer rounded border border-blue-600 bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500" id="sampleButton">サンプルコード</button>
        </div>
      </div>
    </div>
  )
}
