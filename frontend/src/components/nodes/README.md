# ノードコンポーネント

既存の `pad.js` / `callGraph.js` をもとにした、SVG の表示用 React コンポーネントです。`CallGraph` と `PadDiagram` から使用します。

| コンポーネント | 内容 |
| --- | --- |
| `PadNode` | 種類に応じて下記のPADコンポーネントを呼び分ける。描画処理は持たない |
| `NormalPadNode` | 連結を表す通常ノードの矩形。呼び出し先がある場合は `callTarget` を指定 |
| `LoopPadNode` | 前判定は左側、後判定は右側が二重線になる反復ノード。上位で整形したラベルを改行ごとに表示 |
| `IfPadNode` | 選択を表す右側がくぼんだ多角形。旧 `drawIfNode` に対応。ラベルは左端から20pxの位置に表示 |
| `CallGraphNode` | 上位から受け取った表示名をそのまま描く角丸矩形 |
| `ChunkNode` | チャンク名を表示する角丸矩形。所属ノードIDと対象の図の種類を受け取る |

すべて `<svg>` またはその子の `<g>` 内で使用します。`x`・`y` は左上座標、`width`・`height` は外形全体のサイズです。D3 の中心座標を使う場合は、親で幅・高さの半分を引いて渡します。

PADの各コンポーネントは直接使用できます。`NormalPadNode` の既定サイズは100×40、`LoopPadNode` は100×120、`IfPadNode` は200×40です。旧 `drawIfNode` の `width` は外形の半分なので、移植時は2倍した値を渡します。

`LoopPadNode` の `isDoWhile` はdo-whileかどうかを表すbooleanです。省略時は `false`（前判定）。whileなどの前判定では左端から6px、`isDoWhile={true}` を指定したdo-whileの後判定では右端から6pxの位置に縦線を描きます。`PadNode type="loop"` 経由でも指定できます。解析結果をもとに `layout.ts` が本体を配置します。

記法の参考：[東京大学のPAD解説](https://lecture.ecc.u-tokyo.ac.jp/hideo-t/references/pad/pad.html)、[宇都宮大学のPAD表記の説明](https://www.ced.is.utsunomiya-u.ac.jp/lecture/2023/prog/p1/kadai3/kadai3_2.html)。

PADの種類は `normal`（連結）・`if`（選択）・`loop`（反復）の3種類です。コード解析側の式や文の種類とは分けて扱い、else ifも同じ選択ノードで表します。

`NormalPadNode`・`IfPadNode`・`LoopPadNode` 自体は `type` を受け取りません。種類を指定するのは振り分け用の `PadNode` だけです。`NormalPadNode` の任意の `callTarget` は `methodId` で呼び出し先を参照します。末尾は後続ノードへの接続がないことで表します。

共通 props は `nodeId`、`label`、`x`、`y`、`width`、`height`、`selected` と SVG のグループ属性です。`nodeId` は必須の文字列IDです。Reactの `key` には同じIDを指定しますが、`key` はpropsとして渡らないため `nodeId` も渡します。DOMの `id` 属性とは区別します。

`ChunkNode` には必須propsとして `memberNodeIds`（まとめられたノードの文字列IDの配列）と `diagramType`（`pad` または `call-graph`）を渡します。所属と図の種類は上位のデータで管理し、コンポーネントにはpropsとして渡します。SVGの `data-member-node-ids` と `data-diagram-type` は確認用の属性で、所属や展開の処理で読み戻しません。チャンク作成・展開・接続の処理はまだ追加していません。

図全体のデータ型は `../../models/diagram.ts` に分けています。描画部品はラベルからメソッド名を抽出したり、ソースコードのセミコロンを解析したりしません。必要な表示名と改行は上位で用意します。

コールグラフのノードデータ（`MethodData`）にはクラス名・メソッド名・仮引数を保持します。上位で表示文字 `label` を決め、`CallGraphNode` はその描画を担当します。仮引数などの元情報は描画propsとは分けています。呼び出し時の値はエッジのデータで管理します。

引数と値の表示は独立したノードにせず、`../edges/CallGraphEdge.tsx` 内で矢印とまとめて描画します。上位で対応づけた `limit = 3` などの文字列をエッジに渡します。

文字に応じた幅の計測、ノード同士の配置、接続線、選択・ドラッグ・展開などの操作、API 呼び出しは含みません。サイズと状態は親から渡します。ラベルが長い場合は `width` を指定してください。

`selected` は選択中の見た目を指定するだけで、クリックによる選択処理や内部状態はありません。`true` なら背景と枠線が青くなります。ツールチップと強調表示は含みません。Bootstrap・React Flow には依存していません。
