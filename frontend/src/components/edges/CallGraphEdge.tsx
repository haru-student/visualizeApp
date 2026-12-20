import { useId } from 'react'
import type { SVGProps } from 'react'
import type { EdgeId, NodeId } from '../../models/diagram'
import { textWidth } from '../../models/layout'
import { NodeLabel } from '../nodes/NodeLabel'

export interface EdgePoint { x: number; y: number }

export interface CallGraphEdgeProps extends Omit<SVGProps<SVGGElement>, 'children' | 'source' | 'target'> {
  edgeId: EdgeId
  sourceId: NodeId
  targetId: NodeId
  source: EdgePoint
  target: EdgePoint
  argumentLabel?: string
  argumentWidth?: number
}

/** 旧画面と同じ直線の矢印。PADを開いたメソッドへの引数は線の中点に表示する。 */
export function CallGraphEdge({
  edgeId, sourceId, targetId, source, target, argumentLabel = '', argumentWidth, ...groupProps
}: CallGraphEdgeProps) {
  const markerId = `call-graph-arrow-${useId()}`
  const lines = argumentLabel.split('\n')
  const width = argumentWidth ?? Math.max(...lines.map(line => textWidth(line))) + 12
  const height = lines.length * 16 + 12
  const labelX = (source.x + target.x) / 2 - width / 2
  const labelY = (source.y + target.y) / 2 - height / 2

  return <g {...groupProps} data-edge-id={edgeId} data-source-id={sourceId} data-target-id={targetId} data-edge-kind="call-graph">
    <defs>
      <marker id={markerId} viewBox="0 -5 10 10" refX={10} refY={0} markerWidth={6} markerHeight={6} orient="auto">
        <path d="M0,-5L10,0L0,5" fill="#333" />
      </marker>
    </defs>
    <line x1={source.x} y1={source.y} x2={target.x} y2={target.y} stroke="#333" strokeWidth={2} markerEnd={`url(#${markerId})`} />
    {argumentLabel.trim() && <g transform={`translate(${labelX},${labelY})`} data-edge-part="arguments">
      <rect width={width} height={height} rx={4} fill="#fff" stroke="#333" />
      <NodeLabel label={argumentLabel} x={6} y={height / 2} textAnchor="start" />
    </g>}
  </g>
}
