import { nodeLabelFontSize } from '../../models/layout'

interface NodeLabelProps {
  label: string
  x: number
  y: number
  textAnchor?: 'start' | 'middle'
}

/** DOMのサイズ計測や配置の変更を行わず、複数行のSVGテキストを表示する。 */
export function NodeLabel({ label, x, y, textAnchor = 'middle' }: NodeLabelProps) {
  const lines = label.split('\n')
  const firstY = y - (lines.length - 1) * nodeLabelFontSize / 2

  return (
    <text
      x={x}
      y={firstY}
      textAnchor={textAnchor}
      dominantBaseline="central"
      fontSize={nodeLabelFontSize}
      className="fill-[#333] select-none"
      stroke="none"
    >
      {lines.map((line, index) => (
        <tspan key={index} x={x} y={firstY + index * nodeLabelFontSize}>{line}</tspan>
      ))}
    </text>
  )
}
