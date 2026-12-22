import type { SVGProps } from 'react'
import type { MethodId, NodeId, SourceLineRange } from '../../models/diagram'

export type { NodeId } from '../../models/diagram'

/** 座標はノードの左上、幅と高さはノード全体のサイズを表す。 */
export interface NodeProps extends Omit<SVGProps<SVGGElement>, 'children' | 'title' | 'x' | 'y' | 'width' | 'height'> {
  /** Reactのkeyとは別に受け取る、データ上のノードID。 */
  nodeId: NodeId
  label: string
  x?: number
  y?: number
  width?: number
  height?: number
  selected?: boolean
}

export type HighlightOnHover = (range: SourceLineRange | undefined) => Pick<NodeProps, 'onMouseEnter' | 'onMouseLeave'>

/** PADの基本構造である連結・選択・反復を表す。 */
export type PadNodeType = 'normal' | 'if' | 'loop'

/** 表示名ではなくIDで呼び出し先を参照する。 */
export interface CallTarget {
  methodId: MethodId
}

export interface NormalPadNodeProps extends NodeProps {
  /** 呼び出し先がある場合に指定する。通常処理では省略する。 */
  callTarget?: CallTarget
}

export type IfPadNodeProps = NodeProps

export interface LoopPadNodeProps extends NodeProps {
  /** trueなら後判定（do-while）。省略時はfalseで前判定（whileなど）。 */
  isDoWhile?: boolean
}

export type PadNodeProps =
  | (NormalPadNodeProps & { type: 'normal' })
  | (LoopPadNodeProps & { type: 'loop' })
  | (IfPadNodeProps & { type: 'if' })

export interface ChunkNodeProps extends NodeProps {
  /** このチャンクにまとめられたノードのID。所属の管理は上位で行う。 */
  memberNodeIds: readonly NodeId[]
  /** PADとコールグラフのどちらのチャンクかを表す。 */
  diagramType: 'pad' | 'call-graph'
}
