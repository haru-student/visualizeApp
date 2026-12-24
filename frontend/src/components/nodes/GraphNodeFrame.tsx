import { NodeLabel } from './NodeLabel'
import type { NodeProps } from './types'

interface GraphNodeFrameProps extends NodeProps {
  kind: 'call-graph' | 'chunk'
  cornerRadius?: number
  labelAlign?: 'start' | 'middle'
}

/** 矩形ノード共通の表示。配置と操作は親コンポーネントで管理する。 */
export function GraphNodeFrame({
  nodeId, label, x = 0, y = 0, width = 80, height = 40,
  selected = false,
  kind, cornerRadius = 6, labelAlign = 'middle', ...groupProps
}: GraphNodeFrameProps) {
  return (
    <g {...groupProps} transform={`translate(${x}, ${y})`} data-node-id={nodeId} data-node-kind={kind}>
      {groupProps['aria-description'] && <title>{groupProps['aria-description']}</title>}
      <rect
        width={width}
        height={height}
        rx={cornerRadius}
        fill="#fff"
        stroke={selected ? '#1769c2' : '#333'}
        strokeWidth={kind === 'chunk' ? 2.25 : selected ? 2 : 1.5}
      />
      <NodeLabel label={label} x={labelAlign === 'start' ? 6 : width / 2} y={height / 2} textAnchor={labelAlign} />
    </g>
  )
}
