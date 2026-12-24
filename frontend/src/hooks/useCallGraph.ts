import { useMemo, useState } from 'react'
import type { CallGraphData, ChunkData } from '../models/diagram'
import { projectCalls } from '../models/callEdges'
import { nodeLabelPadding, textWidth } from '../models/layout'
import { useGraphLayout } from './useGraphLayout'

type GraphChunk = Extract<ChunkData, { diagramType: 'call-graph' }> & { collapsed: boolean; width: number }
const noChunks: readonly GraphChunk[] = []
const noLabels: ReadonlyMap<string, string> = new Map()

export function useCallGraph(graph: CallGraphData) {
  const signature = useMemo(() => JSON.stringify([
    graph.nodes.map(node => [node.id, node.parameters]),
    graph.edges.map(edge => [edge.sourceId, edge.targetId]),
  ]), [graph])
  const [state, setState] = useState<{ signature: string; chunks: readonly GraphChunk[] }>()
  const [edits, setEdits] = useState<{ graph: CallGraphData; labels: ReadonlyMap<string, string> }>()
  const chunks = state?.signature === signature ? state.chunks : noChunks
  const labels = edits?.graph === graph ? edits.labels : noLabels
  const { owners, methods, collapsed, nodeWidths, layout } = useMemo(() => {
    const collapsed = chunks.filter(chunk => chunk.collapsed)
    const owners = new Map(collapsed.flatMap(chunk => chunk.memberNodeIds.map(id => [id, chunk] as const)))
    const methods = graph.nodes.filter(node => !owners.has(node.id))
      .map(node => {
        const label = labels.get(node.id) ?? node.methodName
        return { ...node, label, width: Math.max(80, textWidth(label) + 2 * nodeLabelPadding) }
      })
    const nodes = [...methods, ...collapsed]
    const nodeWidths = new Map(nodes.map(node => [node.id, node.width]))
    return { owners, methods, collapsed, nodeWidths, layout: { nodes, edges: projectCalls(graph.edges, owners) } }
  }, [chunks, graph, labels])
  const { container, positions, dragHandlers, stop, placeOnNextLayout } = useGraphLayout(layout)

  function keepPositions() {
    stop()
    for (const [id, point] of positions) placeOnNextLayout(id, point)
  }

  function placeCollapsedChunk(chunk: GraphChunk) {
    keepPositions()
    const points = chunk.memberNodeIds.flatMap(id => positions.get(id) ?? [])
    if (points.length) placeOnNextLayout(chunk.id, {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    })
  }

  function createChunk(label: string, ids: readonly string[]) {
    const chunk: GraphChunk = {
      id: `chunk:${chunks.length}`, label, width: Math.max(120, (Array.from(label).length + 6) * 16),
      memberNodeIds: ids, collapsed: true, diagramType: 'call-graph',
    }
    placeCollapsedChunk(chunk)
    setState({ signature, chunks: [...chunks, chunk] })
  }

  function collapseChunk(chunk: GraphChunk) {
    placeCollapsedChunk(chunk)
    setState({ signature, chunks: chunks.map(item => item === chunk ? { ...item, collapsed: true } : item) })
  }

  function expandChunk(chunk: GraphChunk) {
    const point = positions.get(chunk.id)
    if (!point) return
    keepPositions()
    chunk.memberNodeIds.forEach((id, index) => {
      const angle = 2 * Math.PI * index / chunk.memberNodeIds.length
      placeOnNextLayout(id, { x: point.x + Math.cos(angle) * 100, y: point.y + Math.sin(angle) * 100 })
    })
    setState({ signature, chunks: chunks.map(item => item === chunk ? { ...item, collapsed: false } : item) })
  }

  function renameMethod(id: string, label: string) {
    keepPositions()
    setEdits(previous => ({ graph, labels: new Map(previous?.graph === graph ? previous.labels : noLabels).set(id, label) }))
  }

  function renameChunk(id: string, label: string) {
    keepPositions()
    setState(previous => previous?.signature === signature ? { signature, chunks: previous.chunks.map(chunk =>
      chunk.id === id ? { ...chunk, label, width: Math.max(120, textWidth(label) + 2 * nodeLabelPadding) } : chunk,
    ) } : previous)
  }

  return { signature, chunks, owners, methods, collapsed, nodeWidths, container, positions, dragHandlers, stop,
    createChunk, expandChunk, collapseChunk, renameMethod, renameChunk }
}
