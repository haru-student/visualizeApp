/** IDはバックエンドなどのデータ生成側で発行し、表示名からは生成しない。 */
export type NodeId = string
export type MethodId = NodeId
export type EdgeId = string

export interface ParameterData {
  /** 仮引数名。呼び出し時の実引数の値とは区別する。 */
  name: string
  type: string
}

/** メソッドを表すデータ。オーバーロードごとに異なるidを持つ。 */
export interface MethodData {
  id: MethodId
  /** 名前空間や外側の型を含めた所属クラス名。 */
  className: string
  methodName: string
  /** 画面に表示する文字。クラス名や引数型を含めるかは上位で決める。 */
  label: string
  /** メソッドの定義にある仮引数。引数がない場合は空配列。 */
  parameters: readonly ParameterData[]
}

interface PadNodeBase {
  /** 所属メソッドが違っても重複しないIDを使う。 */
  id: NodeId
  label: string
  lineNumber?: number
  endLineNumber?: number
}

export interface SourceLineRange {
  startLine: number
  endLine: number
}

export type PadNodeData =
  | (PadNodeBase & { type: 'normal'; callTargetId?: MethodId })
  | (PadNodeBase & { type: 'if' })
  | (PadNodeBase & { type: 'loop'; isDoWhile?: boolean })

export interface PadEdgeData {
  id: EdgeId
  sourceId: NodeId
  targetId: NodeId
  branch: 'next' | 'true' | 'false' | 'body'
}

export interface PadDiagramData {
  methodId: MethodId
  nodes: readonly PadNodeData[]
  edges: readonly PadEdgeData[]
}

export interface CallArgumentData {
  parameterName: string
  value: string
}

/** 同じメソッド間の呼び出しでも、呼び出し箇所ごとに異なるidを持つ。 */
export interface CallEdgeData {
  id: EdgeId
  sourceId: MethodId
  targetId: MethodId
  padNodeId: NodeId
  arguments: readonly CallArgumentData[]
}

export interface CallGraphData {
  nodes: readonly MethodData[]
  edges: readonly CallEdgeData[]
}

/** POST /api/analyzeが返す、1回分の解析結果。 */
export interface AnalysisResult {
  callGraph: CallGraphData
  padDiagrams: readonly PadDiagramData[]
}

interface ChunkBase {
  id: NodeId
  label: string
  memberNodeIds: readonly NodeId[]
}

/** 所属や展開などの処理は上位で管理し、DOMから読み戻さない。 */
export type ChunkData =
  | (ChunkBase & { diagramType: 'call-graph' })
  | (ChunkBase & { diagramType: 'pad'; methodId: MethodId })

/** 解析結果とは分けて、上位の配置処理で管理する表示上の座標とサイズ。 */
export interface NodeBounds {
  x: number
  y: number
  width: number
  height: number
}
