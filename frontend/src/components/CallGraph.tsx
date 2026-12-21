import { useMemo, useState } from 'react'
import type { AnalysisResult, CallEdgeData, ChunkData } from '../models/diagram'
import { layoutPad, methodBoundary } from '../models/layout'
import { CallGraphNode, ChunkNode } from './nodes'
import { CallGraphEdge } from './edges'
import { PadDiagram } from './PadDiagram'
import { useGraphLayout } from '../hooks/useGraphLayout'

type Chunk = Extract<ChunkData, { diagramType: 'call-graph' }> & { collapsed: boolean; width: number }
const emptySelection = { chunks: [] as readonly Chunk[], selectedIds: [] as readonly string[] }

export function CallGraph({ result }: { result: AnalysisResult }) {
  const { callGraph, padDiagrams } = result
  const graphSignature = useMemo(() => JSON.stringify([
    callGraph.nodes.map(node => [node.id, node.parameters]),
    callGraph.edges.map(edge => [edge.sourceId, edge.targetId]),
  ]), [callGraph])
  const [chunkState, setChunkState] = useState<(typeof emptySelection & { graphSignature: string })>()
  const { chunks, selectedIds } = chunkState?.graphSignature === graphSignature ? chunkState : emptySelection

  const { owners, methods, collapsed, layout } = useMemo(() => {
    const collapsed = chunks.filter(chunk => chunk.collapsed)
    const owners = new Map(collapsed.flatMap(chunk => chunk.memberNodeIds.map(id => [id, chunk] as const)))
    const methods = callGraph.nodes.filter(node => !owners.has(node.id))
    return { owners, methods, collapsed, layout: { nodes: [...methods, ...collapsed], edges: projectCalls(callGraph.edges, owners) } }
  }, [chunks, callGraph])
  const { container, positions, dragHandlers, stop, placeOnNextLayout } = useGraphLayout(layout)
  const [openPads, setOpenPads] = useState<{ graphSignature: string; ids: string[] }>()
  const defaultOpenIds = useMemo(() => callGraph.nodes.length === 1 ? [callGraph.nodes[0].id] : [], [callGraph])
  const openIds = openPads?.graphSignature === graphSignature ? openPads.ids : defaultOpenIds
  const padBounds = useMemo(() => new Map(padDiagrams.map(diagram => [diagram.methodId, layoutPad(diagram)])), [padDiagrams])
  const callEdges = useMemo(() => projectCalls(callGraph.edges, owners, openIds), [callGraph.edges, owners, openIds])

  function select(ids: readonly string[]) {
    setChunkState({ graphSignature, chunks, selectedIds: ids })
  }

  function toggleSelection(id: string) {
    if (chunks.some(chunk => chunk.memberNodeIds.includes(id))) return
    select(selectedIds.includes(id) ? selectedIds.filter(value => value !== id) : [...selectedIds, id])
  }

  function togglePad(id: string) {
    stop()
    setOpenPads(previous => {
      const ids = previous?.graphSignature === graphSignature ? previous.ids : defaultOpenIds
      return { graphSignature, ids: ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id] }
    })
  }

  function keepGraphPositions() {
    stop()
    for (const [id, point] of positions) placeOnNextLayout(id, point)
  }

  function createChunk() {
    if (selectedIds.length < 2) return
    const label = window.prompt('チャンク名を入力してください')?.trim()
    if (!label) return
    const chunk: Chunk = {
      id: `chunk:${chunks.length}`, label, width: Math.max(120, (Array.from(label).length + 6) * 16),
      memberNodeIds: selectedIds, collapsed: true, diagramType: 'call-graph',
    }
    keepGraphPositions()
    const points = chunk.memberNodeIds.flatMap(id => positions.get(id) ?? [])
    if (points.length) placeOnNextLayout(chunk.id, {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    })
    setOpenPads({ graphSignature, ids: openIds.filter(id => !selectedIds.includes(id)) })
    setChunkState({ graphSignature, chunks: [...chunks, chunk], selectedIds: [] })
  }

  function expandChunk(chunk: Chunk) {
    const point = positions.get(chunk.id)
    if (!point) return
    keepGraphPositions()
    chunk.memberNodeIds.forEach((id, index) => {
      const angle = 2 * Math.PI * index / chunk.memberNodeIds.length
      placeOnNextLayout(id, { x: point.x + Math.cos(angle) * 100, y: point.y + Math.sin(angle) * 100 })
    })
    setChunkState({ graphSignature, chunks: chunks.map(item => item === chunk ? { ...item, collapsed: false } : item), selectedIds: [] })
  }

  function argumentLabel(edge: CallEdgeData) {
    if (!openIds.includes(edge.targetId)) return ''
    const method = callGraph.nodes.find(node => node.id === edge.targetId)
    return edge.arguments.map(argument => {
      const parameter = method?.parameters.find(item => item.name === argument.parameterName)
      return `${parameter?.type ?? ''} ${argument.parameterName} = ${argument.value}`.trim()
    }).join('\n')
  }

  return <div ref={container} id="visualSection" className="relative h-full w-full overflow-hidden [contain:paint]"
    onKeyDown={event => { if (event.key === 'Escape') select([]) }}>
    {selectedIds.length >= 2 && <button type="button" id="chunk-create"
      className="absolute top-[16px] right-[16px] z-[3] max-w-[calc(100%-32px)] cursor-pointer rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-xl leading-normal text-white hover:bg-blue-700"
      onClick={createChunk}>まとめる</button>}
    <svg id="graph-layer" className="absolute inset-0 h-full w-full" aria-label="コールグラフ"
      onClick={event => { if (event.target === event.currentTarget) select([]) }}>
      {callEdges.map(({ edge, sourceId, targetId, padNodeId, targetWidth, isAggregated }) => {
        const anchor = positions.get(sourceId)
        const target = positions.get(targetId)
        if (!anchor || !target) return null
        const node = padNodeId && padBounds.get(sourceId)?.get(padNodeId)
        const source = node ? { x: anchor.x + node.x + node.width, y: anchor.y + node.y } : anchor
        return <CallGraphEdge key={edge.id} edgeId={edge.id} sourceId={padNodeId ?? sourceId} targetId={targetId}
          source={source} target={methodBoundary(source, target, targetWidth)}
          argumentLabel={isAggregated ? '' : argumentLabel(edge)} />
      })}
      {methods.map(method => {
        const point = positions.get(method.id)
        if (!point) return null
        const isSelected = selectedIds.includes(method.id)
        const owner = chunks.find(chunk => chunk.memberNodeIds.includes(method.id))
        const methodName = `${method.className}.${method.methodName}`
        return <CallGraphNode key={method.id} nodeId={method.id} label={method.methodName} x={point.x - 40} y={point.y - 20}
          className="cursor-grab touch-none" role="button" tabIndex={0}
          aria-description={`${methodName}\n${owner ? `チャンク: ${owner.label}` : 'Ctrl / ⌘ + クリックで選択'}`}
          aria-label={`${methodName}のPADを開閉`} aria-pressed={isSelected} selected={isSelected}
          onClick={event => { if (event.ctrlKey || event.metaKey) toggleSelection(method.id) }}
          onDoubleClick={event => { if (!event.ctrlKey && !event.metaKey) togglePad(method.id) }}
          onKeyDown={event => {
            if (event.key === ' ' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) {
              event.preventDefault()
              toggleSelection(method.id)
            } else if (event.key === 'Enter') togglePad(method.id)
          }} {...dragHandlers(method.id)} />
      })}
      {collapsed.map(chunk => {
        const point = positions.get(chunk.id)
        if (!point) return null
        const members = callGraph.nodes.filter(node => chunk.memberNodeIds.includes(node.id))
        return <ChunkNode key={chunk.id} nodeId={chunk.id} label={chunk.label} diagramType="call-graph" memberNodeIds={chunk.memberNodeIds}
          x={point.x - chunk.width / 2} y={point.y - 20} width={chunk.width} className="cursor-grab touch-none" role="button" tabIndex={0}
          aria-description={[chunk.label, ...members.map(node => `${node.className}.${node.methodName}`), 'ダブルクリックで展開'].join('\n')}
          aria-label={`${chunk.label}を展開`}
          onDoubleClick={event => { if (!event.ctrlKey && !event.metaKey) expandChunk(chunk) }}
          onKeyDown={event => { if (event.key === 'Enter') expandChunk(chunk) }} {...dragHandlers(chunk.id)} />
      })}
    </svg>
    <svg id="pad-layer" className="pointer-events-none absolute inset-0 h-full w-full" aria-label="PAD">
      {padDiagrams.filter(diagram => openIds.includes(diagram.methodId)).map(diagram => {
        const anchor = positions.get(diagram.methodId)
        return anchor && <PadDiagram key={diagram.methodId} diagram={diagram} bounds={padBounds.get(diagram.methodId)!} x={anchor.x} y={anchor.y} />
      })}
    </svg>
  </div>
}

function projectCalls(edges: readonly CallEdgeData[], owners: ReadonlyMap<string, Chunk>, openIds: readonly string[] = []) {
  const aggregated = new Set<string>()
  return edges.flatMap(edge => {
    const sourceChunk = owners.get(edge.sourceId)
    const targetChunk = owners.get(edge.targetId)
    if (sourceChunk && sourceChunk === targetChunk) return []
    const sourceId = sourceChunk?.id ?? edge.sourceId
    const targetId = targetChunk?.id ?? edge.targetId
    const padNodeId = !sourceChunk && openIds.includes(sourceId) ? edge.padNodeId : undefined
    const isAggregated = !!(sourceChunk || targetChunk)
    if (isAggregated) {
      const key = JSON.stringify([padNodeId ?? sourceId, targetId])
      if (aggregated.has(key)) return []
      aggregated.add(key)
    }
    return [{ edge, sourceId, targetId, padNodeId, targetWidth: targetChunk?.width, isAggregated }]
  })
}
