import type { LoopPadNodeProps } from './types'

export type { LoopPadNodeProps } from './types'

/** 反復ノード。前判定は左側、後判定は右側を二重線にする。 */
export function LoopPadNode({
  nodeId, label, x = 0, y = 0, width = 100, height = 120,
  selected = false, isDoWhile = false, ...groupProps
}: LoopPadNodeProps) {
  const stroke = selected ? '#1769c2' : '#000'
  const dividerX = isDoWhile ? width - 6 : 6
  // コードの解析や改行位置の判断は上位で行い、表示文字だけを受け取る。
  const lines = label.split('\n')

  return (
    <g {...groupProps} transform={`translate(${x}, ${y})`} data-node-id={nodeId} data-node-kind="pad" data-pad-type="loop" data-do-while={isDoWhile}>
      <rect
        width={width}
        height={height}
        fill={selected ? '#e8f2ff' : '#fff'}
        stroke={stroke}
        strokeWidth={selected ? 3 : 1}
      />
      <line x1={dividerX} y1={0} x2={dividerX} y2={height} stroke={stroke} strokeWidth={1} />
      <text x={width / 2} y={height / 2} textAnchor="middle" dy=".35em" className="fill-black text-base select-none" stroke="none">
        {lines.map((line, index) => (
          <tspan key={index} x={width / 2} dy={index === 0 ? 0 : 16}>{line}</tspan>
        ))}
      </text>
    </g>
  )
}
