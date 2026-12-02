import { useId } from 'react'
import type { SVGProps } from 'react'
import { NodeLabel } from '../nodes/NodeLabel'
import type { EdgeId, NodeId } from '../../models/diagram'

export interface EdgePoint {
  x: number
  y: number
}

export interface CallGraphEdgeProps extends Omit<SVGProps<SVGGElement>, 'children' | 'source' | 'target'> {
  /** 呼び出し箇所を識別する、データ上のエッジID。 */
  edgeId: EdgeId
  sourceId: NodeId
  targetId: NodeId
  /** 呼び出し元ノードの境界上の座標。 */
  source: EdgePoint
  /** 呼び出し先ノードの境界上の座標。 */
  target: EdgePoint
  /** 「limit = 3」などの表示文字。複数行は改行で区切る。 */
  argumentLabel?: string
  /** 引数の箱の幅。省略時は120。 */
  argumentWidth?: number
}

/** 呼び出しの矢印と、その呼び出しに属する引数表示をまとめて描く。 */
export function CallGraphEdge({
  edgeId, sourceId, targetId, source, target, argumentLabel = '', argumentWidth = 120, ...groupProps
}: CallGraphEdgeProps) {
  // 複数のエッジを描いても矢印マーカーのIDが重複しないようにする。
  const markerId = `call-graph-arrow-${useId()}`
  const hasArguments = argumentLabel.trim().length > 0
  const argumentHeight = argumentLabel.split('\n').length * 16 + 12
  const labelX = (source.x + target.x) / 2 - argumentWidth / 2
  const labelY = (source.y + target.y) / 2 - argumentHeight / 2

  return (
    <g {...groupProps} data-edge-id={edgeId} data-source-id={sourceId} data-target-id={targetId} data-edge-kind="call-graph">
      <defs>
        <marker id={markerId} viewBox="0 -5 10 10" refX={10} refY={0} markerWidth={6} markerHeight={6} orient="auto">
          <path d="M0,-5L10,0L0,5" fill="#333" />
        </marker>
      </defs>
      <line
        x1={source.x}
        y1={source.y}
        x2={target.x}
        y2={target.y}
        stroke="#333"
        strokeWidth={2}
        markerEnd={`url(#${markerId})`}
      />
      {hasArguments && (
        <g transform={`translate(${labelX}, ${labelY})`} data-edge-part="arguments">
          <rect width={argumentWidth} height={argumentHeight} rx={4} fill="#fff" stroke="#333" strokeWidth={1} />
          <NodeLabel label={argumentLabel} x={6} y={argumentHeight / 2} textAnchor="start" />
        </g>
      )}
    </g>
  )
}
