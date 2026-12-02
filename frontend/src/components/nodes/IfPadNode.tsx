import { NodeLabel } from './NodeLabel'
import type { IfPadNodeProps } from './types'

/** 選択を表すノード。旧pad.jsのdrawIfNodeと同じ形で描画する。 */
export function IfPadNode({
  nodeId, label, x = 0, y = 0, width = 200, height = 40,
  selected = false, ...groupProps
}: IfPadNodeProps) {
  // 旧実装のwidthは外形の半分だったが、このpropsでは外形全体の幅を指定する。
  const points = `0,0 0,${height} ${width},${height} ${width * 0.75},${height / 2} ${width},0`

  return (
    <g {...groupProps} transform={`translate(${x}, ${y})`} data-node-id={nodeId} data-node-kind="pad" data-pad-type="if">
      <polygon
        points={points}
        fill={selected ? '#e8f2ff' : '#fff'}
        stroke={selected ? '#1769c2' : '#000'}
        strokeWidth={selected ? 3 : 1}
      />
      <NodeLabel label={label} x={20} y={height / 2} textAnchor="start" />
    </g>
  )
}
