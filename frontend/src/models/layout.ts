import type { NodeBounds, PadDiagramData } from './diagram'

export function textWidth(text: string, fontSize = 16) {
  const context = document.createElement('canvas').getContext('2d')!
  context.font = `${fontSize}px ${getComputedStyle(document.body).fontFamily}`
  return context.measureText(text).width
}

/** 旧PADと同じ幅・高さ・間隔で、分岐の本体を右、後続を下に配置する。 */
export function layoutPad(diagram: PadDiagramData) {
  const nodes = new Map(diagram.nodes.map(node => [node.id, node]))
  const bounds = new Map<string, NodeBounds>()

  function place(id: string, x: number, y: number): number {
    const node = nodes.get(id)
    if (!node || bounds.has(id)) return y
    const labelWidth = Math.max(100, textWidth(node.label) + 20)
    const size = {
      x, y,
      width: node.type === 'loop' ? 100 : node.type === 'if' ? labelWidth * 1.4 : labelWidth,
      height: node.type === 'loop' ? 120 : 40,
    }
    bounds.set(id, size)
    let bottom = y + size.height
    const edges = diagram.edges.filter(edge => edge.sourceId === id)
    for (const edge of edges.filter(edge => edge.branch !== 'next')) {
      const branchY = edge.branch === 'body' ? y + size.height / 2
        : edge.branch === 'false' ? y + size.height : y
      const childX = edge.branch === 'body' && nodes.get(edge.targetId)?.type === 'loop'
        ? x + 140 : x + size.width + 20
      const childBottom = place(edge.targetId, childX, branchY)
      bottom = Math.max(bottom, childBottom)
      if (edge.branch === 'true') {
        size.height = Math.max(40, childBottom - y + 20)
        bottom = Math.max(bottom, y + size.height)
      }
    }
    const next = edges.find(edge => edge.branch === 'next')
    return next ? place(next.targetId, x, bottom + (nodes.get(next.targetId)?.type === 'loop' ? 40 : 20)) : bottom
  }

  let bottom = 50
  for (const node of diagram.nodes) {
    if (!bounds.has(node.id)) bottom = place(node.id, 0, bottom) + 20
  }
  return bounds
}

/** 矢印の終点をノードの外周に合わせる。 */
export function methodBoundary(source: { x: number; y: number }, target: { x: number; y: number }, width = 80) {
  const dx = target.x - source.x
  const dy = target.y - source.y
  const length = Math.hypot(dx, dy)
  if (!length) return target
  const boundary = Math.min(dx ? width / 2 * length / Math.abs(dx) : Infinity, dy ? 20 * length / Math.abs(dy) : Infinity)
  const ratio = Math.max(0, length - boundary) / length
  return { x: source.x + dx * ratio, y: source.y + dy * ratio }
}
