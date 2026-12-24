import type { ChunkData, NodeBounds, PadDiagramData, SourceLineRange } from './diagram'
import { layoutPad, textWidth } from './layout'

export type PadChunk = Extract<ChunkData, { diagramType: 'pad' }> & {
  entryId: string
  collapsed: boolean
  signature: string
}

export function padChunkEntry(diagram: PadDiagramData, ids: readonly string[]) {
  if (ids.length < 2) return
  const selected = new Set(ids)
  const internalTargets = new Set<string>()
  const continuation = new Map<string, string>()
  const incoming = []
  const outgoing = []
  for (const edge of diagram.edges) {
    const source = selected.has(edge.sourceId)
    const target = selected.has(edge.targetId)
    if (source && target) {
      internalTargets.add(edge.targetId)
      if (edge.branch === 'next') continuation.set(edge.sourceId, edge.targetId)
    } else if (target) incoming.push(edge)
    else if (source) outgoing.push(edge)
  }
  // PADの接続は木構造なので、内部から到達できないノードが1つなら連結している。
  const roots = ids.filter(id => !internalTargets.has(id))
  if (roots.length !== 1 || incoming.length > 1 || outgoing.length > 1) return
  const [entry] = roots
  if (incoming.some(edge => edge.targetId !== entry)) return
  if (outgoing.length) {
    // 外へ続けるのは入口と同じ列だけ。分岐やループの本体を途中で切らない。
    const [exit] = outgoing
    let node = entry
    for (let next = continuation.get(node); next; next = continuation.get(node)) node = next
    if (exit.branch !== 'next' || exit.sourceId !== node) return
  }
  return entry
}

export function padChunkLineRange(diagram: PadDiagramData, ids: readonly string[]): SourceLineRange | undefined {
  const members = new Set(ids)
  let startLine = Infinity
  let endLine = 0
  for (const node of diagram.nodes) {
    if (!members.has(node.id) || node.lineNumber === undefined) continue
    startLine = Math.min(startLine, node.lineNumber)
    endLine = Math.max(endLine, node.endLineNumber ?? node.lineNumber)
  }
  return startLine <= endLine ? { startLine, endLine } : undefined
}

export function projectPad(diagram: PadDiagramData, originalBounds: ReadonlyMap<string, NodeBounds>, chunks: readonly PadChunk[]) {
  const collapsed = chunks.filter(chunk => chunk.collapsed)
  const owners = new Map(collapsed.flatMap(chunk => chunk.memberNodeIds.map(id => [id, chunk.id] as const)))
  const bounds = new Map(originalBounds)
  for (const chunk of collapsed) {
    const entry = originalBounds.get(chunk.entryId)!
    bounds.set(chunk.id, { x: entry.x, y: entry.y, width: Math.max(120, textWidth(chunk.label) + 24), height: 40 })
  }
  const edges = diagram.edges.flatMap(edge => {
    const sourceId = owners.get(edge.sourceId) ?? edge.sourceId
    const targetId = owners.get(edge.targetId) ?? edge.targetId
    return sourceId === targetId ? [] : [{ ...edge, sourceId, targetId }]
  })
  return { nodes: diagram.nodes.filter(node => !owners.has(node.id)), edges, collapsed, owners, bounds }
}

export function createPadViews(diagrams: readonly PadDiagramData[], chunks: readonly PadChunk[], editedLabels: ReadonlyMap<string, string>) {
  return new Map(diagrams.map(diagram => {
    const signature = JSON.stringify(diagram, (key, value) => key === 'lineNumber' || key === 'endLineNumber' ? undefined : value)
    const members = chunks.filter(chunk => chunk.signature === signature)
    const labels = new Map(diagram.nodes.map(node => {
      const originalLabel = node.type === 'loop' && node.label.includes('\n')
        ? node.label.replace(/^.*?([@\p{L}_][\p{L}\p{N}_]*\s*=)/u, '$1') : node.label
      return [node.id, editedLabels.get(node.id) ?? originalLabel]
    }))
    return [diagram.methodId, { diagram, signature, labels, chunks: members, ...projectPad(diagram, layoutPad(diagram, labels), members) }]
  }))
}
