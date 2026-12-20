import { useMemo, useState } from 'react'
import type { AnalysisResult, CallEdgeData } from '../models/diagram'
import { layoutPad, methodBoundary } from '../models/layout'
import { CallGraphNode } from './nodes'
import { CallGraphEdge } from './edges'
import { PadDiagram } from './PadDiagram'
import { useGraphLayout } from '../hooks/useGraphLayout'

export function CallGraph({ result }: { result: AnalysisResult }) {
  const { container, positions, dragHandlers, stop } = useGraphLayout(result.callGraph)
  const graphSignature = JSON.stringify([
    result.callGraph.nodes.map(node => [node.id, node.parameters]),
    result.callGraph.edges.map(edge => [edge.sourceId, edge.targetId]),
  ])
  const [openPads, setOpenPads] = useState<{ graphSignature: string; ids: string[] } | null>(null)
  const defaultOpenIds = result.callGraph.nodes.length === 1 ? [result.callGraph.nodes[0].id] : []
  const openIds = openPads?.graphSignature === graphSignature ? openPads.ids : defaultOpenIds
  const padBounds = useMemo(() => new Map(result.padDiagrams.map(diagram =>
    [diagram.methodId, layoutPad(diagram)],
  )), [result.padDiagrams])

  function togglePad(id: string) {
    stop()
    setOpenPads(previous => {
      const ids = previous?.graphSignature === graphSignature ? previous.ids : defaultOpenIds
      return { graphSignature, ids: ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id] }
    })
  }

  function argumentLabel(edge: CallEdgeData) {
    if (!openIds.includes(edge.targetId)) return ''
    const method = result.callGraph.nodes.find(node => node.id === edge.targetId)
    return edge.arguments.map(argument => {
      const parameter = method?.parameters.find(item => item.name === argument.parameterName)
      return `${parameter?.type ?? ''} ${argument.parameterName} = ${argument.value}`.trim()
    }).join('\n')
  }

  return <div ref={container} id="visualSection" className="relative h-full w-full overflow-hidden [contain:paint]">
    <svg id="graph-layer" className="absolute inset-0 h-full w-full" aria-label="コールグラフ">
      {result.callGraph.edges.map(edge => {
        const source = positions.get(edge.sourceId)
        const target = positions.get(edge.targetId)
        if (!source || !target || openIds.includes(edge.sourceId)) return null
        return <CallGraphEdge key={edge.id} edgeId={edge.id} sourceId={edge.sourceId} targetId={edge.targetId}
          source={source} target={methodBoundary(source, target)} argumentLabel={argumentLabel(edge)} />
      })}
      {result.callGraph.edges.filter(edge => openIds.includes(edge.sourceId)).map(edge => {
        const anchor = positions.get(edge.sourceId)
        const node = padBounds.get(edge.sourceId)?.get(edge.padNodeId)
        const target = positions.get(edge.targetId)
        if (!anchor || !node || !target) return null
        const source = { x: anchor.x + node.x + node.width, y: anchor.y + node.y }
        return <CallGraphEdge key={`pad-${edge.id}`} edgeId={edge.id} sourceId={edge.padNodeId} targetId={edge.targetId}
          source={source} target={methodBoundary(source, target)} argumentLabel={argumentLabel(edge)} />
      })}
      {result.callGraph.nodes.map(method => {
        const point = positions.get(method.id)
        if (!point) return null
        return <CallGraphNode key={method.id} nodeId={method.id} label={method.methodName} x={point.x - 40} y={point.y - 20}
          className="cursor-grab touch-none focus:outline-none" role="button" tabIndex={0} aria-label={`${method.className}.${method.methodName}のPADを開閉`}
          onDoubleClick={() => togglePad(method.id)}
          onKeyDown={event => { if (event.key === 'Enter') togglePad(method.id) }}
          {...dragHandlers(method.id)} />
      })}
    </svg>
    <svg id="pad-layer" className="pointer-events-none absolute inset-0 h-full w-full" aria-label="PAD">
      {result.padDiagrams.filter(diagram => openIds.includes(diagram.methodId)).map(diagram => {
        const anchor = positions.get(diagram.methodId)
        return anchor && <PadDiagram key={diagram.methodId} diagram={diagram} bounds={padBounds.get(diagram.methodId)!} x={anchor.x} y={anchor.y} />
      })}
    </svg>
  </div>
}
