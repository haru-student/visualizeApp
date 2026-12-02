import { NodeLabel } from './NodeLabel'
import type { NormalPadNodeProps } from './types'

/** 連結を表す通常ノード。処理内容にかかわらず矩形で描画する。 */
export function NormalPadNode({
  nodeId, label, callTarget, x = 0, y = 0, width = 100, height = 40,
  selected = false, ...groupProps
}: NormalPadNodeProps) {
  return (
    <g
      {...groupProps}
      transform={`translate(${x}, ${y})`}
      data-node-kind="pad"
      data-node-id={nodeId}
      data-pad-type="normal"
      data-called-method-id={callTarget?.methodId}
    >
      <rect
        width={width}
        height={height}
        fill={selected ? '#e8f2ff' : '#fff'}
        stroke={selected ? '#1769c2' : '#000'}
        strokeWidth={selected ? 3 : 1}
      />
      <NodeLabel label={label} x={width / 2} y={height / 2} />
    </g>
  )
}
