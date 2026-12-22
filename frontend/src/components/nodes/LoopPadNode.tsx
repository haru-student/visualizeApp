import { loopDividerInset, nodeLabelPadding } from '../../models/layout'
import { NodeLabel } from './NodeLabel'
import type { LoopPadNodeProps } from './types'

export type { LoopPadNodeProps } from './types'

/** 反復ノード。前判定は左側、後判定は右側を二重線にする。 */
export function LoopPadNode({
  nodeId, label, x = 0, y = 0, width = 100, height = 120,
  selected = false, isDoWhile = false, ...groupProps
}: LoopPadNodeProps) {
  const dividerX = isDoWhile ? width - loopDividerInset : loopDividerInset
  const labelX = isDoWhile ? nodeLabelPadding : dividerX + nodeLabelPadding

  return (
    <g {...groupProps} transform={`translate(${x}, ${y})`} data-node-id={nodeId} data-node-kind="pad" data-pad-type="loop" data-do-while={isDoWhile}>
      <rect
        width={width}
        height={height}
        fill="#fff"
        stroke={selected ? '#1769c2' : '#000'}
        strokeWidth={selected ? 1.5 : 1}
      />
      <line x1={dividerX} y1={0} x2={dividerX} y2={height} stroke="#000" strokeWidth={1} />
      <NodeLabel label={label} x={labelX} y={height / 2} textAnchor="start" />
    </g>
  )
}
