interface NodeLabelProps {
  label: string
  x: number
  y: number
  textAnchor?: 'start' | 'middle'
}

/** DOMのサイズ計測や配置の変更を行わず、複数行のSVGテキストを表示する。 */
export function NodeLabel({ label, x, y, textAnchor = 'middle' }: NodeLabelProps) {
  const lines = label.split('\n')

  return (
    <text
      x={x}
      y={y - (lines.length - 1) * 8}
      textAnchor={textAnchor}
      dominantBaseline="central"
      className="fill-[#333] text-base select-none"
      stroke="none"
    >
      {lines.map((line, index) => (
        <tspan key={index} x={x} dy={index === 0 ? 0 : 16}>{line}</tspan>
      ))}
    </text>
  )
}
