import type { NodeBounds, PadDiagramData, PadNodeData } from './diagram'

export const nodeLabelFontSize = 16
export const nodeLabelPadding = 10
export const loopDividerInset = 6

export function textWidth(text: string, fontSize = nodeLabelFontSize) {
  const context = document.createElement('canvas').getContext('2d')!
  context.font = `${fontSize}px ${getComputedStyle(document.body).fontFamily}`
  return Math.max(...text.split('\n').map(line => context.measureText(line).width))
}

export function padNodeLabel(node: PadNodeData) {
  return node.type === 'loop' && node.label.includes('\n')
    ? node.label.replace(/^.*?([@\p{L}_][\p{L}\p{N}_]*\s*=)/u, '$1') : node.label
}

/** 旧PADと同じ幅・高さ・間隔で、分岐の本体を右、後続を下に配置する。 */
export function layoutPad(diagram: PadDiagramData) {
  const nodes = new Map(diagram.nodes.map(node => [node.id, node]))
  const bounds = new Map<string, NodeBounds>()

  function place(id: string, x: number, y: number): number {
    const node = nodes.get(id)
    if (!node || bounds.has(id)) return y
    const label = padNodeLabel(node)
    const labelWidth = Math.max(100, textWidth(label) + 2 * nodeLabelPadding
      + (node.type === 'loop' ? loopDividerInset : 0))
    const labelHeight = label.split('\n').length * nodeLabelFontSize + 16
    const size = {
      x, y,
      width: node.type === 'if' ? labelWidth * 1.4 : labelWidth,
      height: Math.max(node.type === 'loop' ? 120 : 40, labelHeight),
    }
    bounds.set(id, size)
    let bottom = y + size.height
    const edges = diagram.edges.filter(edge => edge.sourceId === id)
    for (const edge of edges.filter(edge => edge.branch !== 'next')) {
      const branchY = edge.branch === 'body' ? y + size.height / 2
        : edge.branch === 'false' ? y + size.height : y
      const gap = edge.branch === 'body' && nodes.get(edge.targetId)?.type === 'loop' ? 40 : 20
      const childX = x + size.width + gap
      const childBottom = place(edge.targetId, childX, branchY)
      bottom = Math.max(bottom, childBottom)
      if (edge.branch === 'true') {
        size.height = Math.max(size.height, childBottom - y + 20)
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
