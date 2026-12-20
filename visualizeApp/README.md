# visualizeApp バックエンド

C#コードからコールグラフとPADを生成するASP.NET Coreアプリです。このREADMEでは、旧Razor画面向けAPIと、React向けに追加した新APIのデータ構造を比較します。

旧APIは互換用として残しています。新APIは実装済みですが、Reactの画面操作にはまだ接続していません。

## 変更の概要

| 項目 | 旧API | 新API |
| --- | --- | --- |
| 取得手順 | POSTで解析後、2つのGETで取得 | POSTのレスポンスだけで取得 |
| 入力 | multipart/form-dataのcsFile | JSONのcode |
| 結果の保持 | サーバーの結果ストア＋セッションの結果ID | 結果を直接返し、React側で保持 |
| 外側の構造 | コールグラフとPADが別レスポンス | callGraphとpadDiagramsをまとめて返す |
| プロパティ名 | コールグラフはcamelCase、PADはPascalCase | camelCaseに統一 |
| メソッドID | 数値。クラス名＋メソッド名から採番 | Roslynの宣言ID。オーバーロードも区別 |
| PADノードID | メソッド内の数値連番 | メソッドID＋ソース位置の文字列 |
| PADの所属 | 各ノード・接続のClass、Methodで識別 | PAD全体のmethodIdで識別 |
| 仮引数 | parametersに文字列 | parametersに名前・型のオブジェクト配列 |
| 実引数 | PADノードのArgumentsに文字列 | 呼び出しエッジのargumentsに対応関係の配列 |
| 呼び出し箇所 | コールグラフの接続には専用IDなし | エッジIDとpadNodeIdで識別 |
| PADの種類 | expression、localDeclaration、methodCall、if、else if、loopなど | normal、if、loop |
| 後判定 | 旧解析ではdo-whileを専用構造として扱わない | loopのisDoWhileで区別 |

## 比較に使うコード

以下の各JSONは、このコードを解析した例です。

```csharp
using System;
class C
{
    static void Main()
    {
        Count(3);
        Console.WriteLine("done");
    }
    static void Count(int limit)
    {
        Console.WriteLine(limit);
    }
}
```

## 変更前の取得手順とデータ構造

### 1. POST /Home/ProcessFile

`multipart/form-data` の `csFile` にファイルを送ります。成功時のレスポンスは次のとおりです。解析データ自体は含みません。

```json
{ "success": true }
```

解析結果は `VisualizationResultStore` に保存し、結果IDをセッションの `VisualizationResultId` に保持します。続くGETでは同じセッションCookieが必要です。

### 2. GET /api/visualize/call-graph

```json
{
  "nodes": [
    {
      "id": 0,
      "label": "C.Main",
      "parameters": ""
    },
    {
      "id": 1,
      "label": "C.Count",
      "parameters": "int limit"
    }
  ],
  "links": [
    {
      "source": 0,
      "target": 1
    }
  ]
}
```

- `nodes[].id` は数値のメソッドIDです。
- `label` はクラス名とメソッド名を結合した文字列です。
- `parameters` は仮引数をまとめた文字列です。
- `links[].source`・`target` はメソッドIDを参照します。
- 旧実装は `クラス名.メソッド名` を識別に使うため、同じクラスのオーバーロードを区別できません。

### 3. GET /api/visualize/pad-diagram

```json
{
  "Nodes": [
    {
      "Id": 0,
      "Type": "methodCall",
      "Label": "Count(3)",
      "Class": "C",
      "Method": "Main",
      "CalledClass": "C",
      "CalledMethod": "Count",
      "Arguments": "3",
      "Depth": 0,
      "LineNumber": 6
    },
    {
      "Id": 1,
      "Type": "expression",
      "Label": "Console.WriteLine(\"done\")",
      "Class": "C",
      "Method": "Main",
      "CalledClass": null,
      "CalledMethod": null,
      "Arguments": null,
      "Depth": 0,
      "LineNumber": 7
    },
    {
      "Id": 0,
      "Type": "expression",
      "Label": "Console.WriteLine(limit)",
      "Class": "C",
      "Method": "Count",
      "CalledClass": null,
      "CalledMethod": null,
      "Arguments": null,
      "Depth": 0,
      "LineNumber": 11
    }
  ],
  "Links": [
    {
      "Node1": 0,
      "Node2": 1,
      "Type": "normal",
      "Class": "C",
      "Method": "Main"
    }
  ]
}
```

- 複数メソッドのノードを1つの `Nodes` 配列に格納しています。
- `Id` はメソッドごとに0から採番するため、単独では一意ではありません。`Class`・`Method` と合わせて扱います。
- `Depth` は構造の深さ、`LineNumber` はソースコードの行番号です。
- 呼び出しノードは `CalledClass`・`CalledMethod`・`Arguments` を持ちます。
- `Links` は `Node1`・`Node2` を `Class`・`Method` の範囲内で参照します。
- 旧接続の種類は `normal`・`true`・`false`・`loop` です。
- 結果が保存されていない場合、取得用GETはJSONの `null` を返します。

## 変更後の取得手順とデータ構造

### POST /api/analyze

`Content-Type: application/json` でコード文字列を送ります。

```json
{
  "code": "using System;\nclass C\n{\n    static void Main()\n    {\n        Count(3);\n        Console.WriteLine(\"done\");\n    }\n    static void Count(int limit)\n    {\n        Console.WriteLine(limit);\n    }\n}"
}
```

HTTP 200のレスポンスに、解析結果をすべて含めます。セッションCookie、結果保存、取得用GETは不要です。

```json
{
  "callGraph": {
    "nodes": [
      {
        "id": "M:C.Main",
        "className": "C",
        "methodName": "Main",
        "label": "Main",
        "parameters": []
      },
      {
        "id": "M:C.Count(System.Int32)",
        "className": "C",
        "methodName": "Count",
        "label": "Count",
        "parameters": [
          {
            "name": "limit",
            "type": "int"
          }
        ]
      }
    ],
    "edges": [
      {
        "id": "call:M:C.Main:61",
        "sourceId": "M:C.Main",
        "targetId": "M:C.Count(System.Int32)",
        "padNodeId": "pad:M:C.Main:61",
        "arguments": [
          {
            "parameterName": "limit",
            "value": "3"
          }
        ]
      }
    ]
  },
  "padDiagrams": [
    {
      "methodId": "M:C.Main",
      "nodes": [
        {
          "id": "pad:M:C.Main:61",
          "type": "normal",
          "label": "Count(3)",
          "callTargetId": "M:C.Count(System.Int32)"
        },
        {
          "id": "pad:M:C.Main:79",
          "type": "normal",
          "label": "Console.WriteLine(\"done\")"
        }
      ],
      "edges": [
        {
          "id": "pad-edge:pad:M:C.Main:61:next:pad:M:C.Main:79",
          "sourceId": "pad:M:C.Main:61",
          "targetId": "pad:M:C.Main:79",
          "branch": "next"
        }
      ]
    },
    {
      "methodId": "M:C.Count(System.Int32)",
      "nodes": [
        {
          "id": "pad:M:C.Count(System.Int32):159",
          "type": "normal",
          "label": "Console.WriteLine(limit)"
        }
      ],
      "edges": []
    }
  ]
}
```

上記のPADノードIDと呼び出しIDの末尾は、比較用コード内のソース位置です。改行や空白を変更すると位置とIDも変わります。

### callGraph.nodes：メソッド

| フィールド | 内容 |
| --- | --- |
| id | メソッドの宣言ID。名前空間・所属型・引数型などで区別 |
| className | 名前空間や外側の型を含む所属クラス名 |
| methodName | メソッド名 |
| label | 表示文字。現在はメソッド名 |
| parameters | 仮引数のname・typeの配列。引数なしは空配列 |

IDと表示文字を分けているため、表示にクラス名や引数型を追加しても接続先は変わりません。

### callGraph.edges：呼び出し

| フィールド | 内容 |
| --- | --- |
| id | 呼び出し箇所ごとのID |
| sourceId | 呼び出し元のメソッドID |
| targetId | 呼び出し先のメソッドID |
| padNodeId | 呼び出し箇所を含むPADノードのID |
| arguments | 仮引数名parameterNameと、渡す式の文字列valueの配列 |

同じメソッドを複数回呼ぶ場合も、呼び出し箇所ごとに別のエッジになります。値は実行結果ではありません。`Count(n + 1)` なら `value` は `"n + 1"` です。名前付き引数もRoslynで仮引数に対応づけます。省略された既定引数は追加せず、展開されたparams引数は同じ仮引数名の項目を複数返します。

### padDiagrams：メソッドごとのPAD

| フィールド | 内容 |
| --- | --- |
| methodId | 所属メソッドID |
| nodes | そのメソッドのPADノード一覧 |
| edges | そのメソッド内の構造上の接続一覧 |

PADノードは `id`・`type`・`label` を持ちます。

- `normal`：通常処理。単一の対象メソッド呼び出しを含む場合は `callTargetId` も持ちます。
- `if`：選択。else ifもこの種類です。
- `loop`：反復。`isDoWhile: false` は前判定、`true` は後判定です。
- 関係のない `callTargetId`・`isDoWhile` はnullではなく省略します。
- 後続ノードがなければ末尾として扱い、終了専用ノードは作りません。
- 新レスポンスには旧 `Depth`・`LineNumber` に対応するフィールドは現時点ではありません。深さは構造上の接続から扱い、エディターとの行連携に必要なソース位置情報は別途追加が必要です。

PAD接続は `id`・`sourceId`・`targetId`・`branch` を持ちます。

| branch | 内容 |
| --- | --- |
| next | 同階層の後続 |
| true | 条件成立時の分岐先 |
| false | 条件不成立時の分岐先 |
| body | 反復本体 |

これはPADの構造を表す接続であり、実行順のCFGやループの戻り線ではありません。

## フロント側で管理する情報

座標・サイズ、選択状態、チャンクとその所属・展開状態は解析レスポンスには含めません。React側で解析結果とは分けて管理します。IDを使って選択や接続を参照し、DOMのdata属性から状態を読み戻しません。

フロント側の型は [diagram.ts](../frontend/src/models/diagram.ts) です。React画面が `POST /api/analyze` で `AnalysisResult` を取得し、コールグラフとメソッドごとのPADを描画します。

## 入力エラー・対応範囲

- 新APIはコード未指定・空入力・不正なJSONをHTTP 400で返します。
- コンパイルエラーはHTTP 422で、`{ "message": "処理に失敗しました。" }` を返します。
- 単一ファイル内のメソッド宣言を対象とし、名前空間・入れ子型・オーバーロード・ジェネリック・式形式メソッドに対応します。
- PADとして構造化する文はif、for、while、do-while、foreach、ブロックです。その他の文は通常ノードとして保持します。
- 外部メソッド、コンストラクター、ローカル関数、ラムダの独立したPADは現在の対象外です。仮想呼び出しの実行時候補の列挙も行いません。
- メソッドID以外はソース位置を含むため、異なる解析結果のノードや接続を混ぜず、結果全体を置き換えます。

## 関連実装

| 内容 | ファイル |
| --- | --- |
| 旧API | [HomeController.cs](Controllers/HomeController.cs) |
| 旧データ型 | [padDiagram.cs](Models/padDiagram.cs)、[JsonExporter.cs](Services/JsonExporter.cs) |
| 新API | [AnalysisController.cs](Controllers/AnalysisController.cs) |
| 新リクエスト型 | [AnalyzeRequest.cs](Models/Analysis/AnalyzeRequest.cs) |
| 新レスポンス型 | [AnalysisResult.cs](Models/Analysis/AnalysisResult.cs) |
| コールグラフ型 | [CallGraphResult.cs](Models/Analysis/CallGraphResult.cs) |
| PAD型 | [PadResult.cs](Models/Analysis/PadResult.cs) |
| 新解析処理 | [AnalysisService.cs](Services/AnalysisService.cs) |

バックエンドはリポジトリのルートから `dotnet run --project visualizeApp --launch-profile http` で起動できます。

