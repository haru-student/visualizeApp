import { useMemo, useState } from 'react'
import type { AnalysisResult, CallEdgeData } from '../models/diagram'
import { methodBoundary } from '../models/layout'
import { padChunkEntry } from '../models/padChunks'
import { projectCalls } from '../models/callEdges'
import { useCallGraph } from '../hooks/useCallGraph'
import { usePadDiagrams } from '../hooks/usePadDiagrams'
import { useRangeSelection } from '../hooks/useRangeSelection'
import { CallGraph } from './CallGraph'
import { CallGraphEdge } from './edges'
import { PadDiagram } from './PadDiagram'

const noSelection: readonly string[] = []

export function DiagramView({ result }: { result: AnalysisResult }) {
  const { callGraph, padDiagrams } = result
  const graph = useCallGraph(callGraph)
  const { signature, container, positions, owners, methods, chunks, collapsed, dragHandlers } = graph
  const pads = usePadDiagrams(padDiagrams, signature, callGraph.nodes.length === 1 ? callGraph.nodes[0].id : undefined)
  const { views, openIds } = pads
  const [selection, setSelection] = useState<{ signature: string; ids: readonly string[]; methodId?: string }>()
  const selectedPad = selection?.methodId && openIds.includes(selection.methodId) ? views.get(selection.methodId) : undefined
  const graphSelectedIds = selection && !selection.methodId && selection.signature === signature ? selection.ids : noSelection
  const padSelectedIds = selectedPad && selection?.signature === selectedPad.signature ? selection.ids : noSelection
  const selectedIds = selectedPad ? padSelectedIds : graphSelectedIds
  const entryId = selectedPad && padChunkEntry(selectedPad.diagram, padSelectedIds)
  const callEdges = useMemo(() => {
    const padOwners = new Map([...views.values()].flatMap(pad => [...pad.owners]))
    return projectCalls(callGraph.edges, owners, openIds, padOwners)
  }, [callGraph.edges, owners, openIds, views])

  function canSelect(id: string, methodId?: string) {
    const groups = methodId ? views.get(methodId)?.chunks : chunks
    return !groups?.some(chunk => chunk.memberNodeIds.includes(id))
  }

  function toggleSelection(id: string, methodId?: string) {
    if (!canSelect(id, methodId)) return
    const currentSignature = (methodId && views.get(methodId)?.signature) || signature
    setSelection(previous => {
      const ids = previous?.signature === currentSignature && previous.methodId === methodId ? previous.ids : noSelection
      return { signature: currentSignature, methodId, ids: ids.includes(id) ? ids.filter(value => value !== id) : [...ids, id] }
    })
  }

  const range = useRangeSelection(() => [
    ...methods.flatMap(({ id }) => {
      const point = positions.get(id)
      return point && canSelect(id) ? [{ id, ...point }] : []
    }),
    ...openIds.flatMap(methodId => {
      const pad = views.get(methodId)
      const anchor = positions.get(methodId)
      if (!pad || !anchor) return []
      return pad.nodes.flatMap(({ id }) => {
        const bounds = pad.bounds.get(id)
        return bounds && canSelect(id, methodId) ? [{ id, methodId,
          x: anchor.x + bounds.x + bounds.width / 2, y: anchor.y + bounds.y + bounds.height / 2,
        }] : []
      })
    }),
  ], (ids, methodId) => {
    const currentSignature = (methodId && views.get(methodId)?.signature) || signature
    setSelection(ids.length ? { signature: currentSignature, methodId, ids } : undefined)
  }, graph.stop)

  function togglePad(id: string) {
    graph.stop()
    if (selection?.methodId === id) setSelection(undefined)
    pads.toggle(id)
  }

  function createChunk() {
    if (selectedIds.length < 2 || (selectedPad && !entryId)) return
    const label = window.prompt('チャンク名を入力してください')?.trim()
    if (!label) return
    if (selectedPad && entryId) {
      pads.createChunk(selectedPad.diagram.methodId, entryId, label, selectedIds)
    } else {
      graph.createChunk(label, selectedIds)
      pads.close(selectedIds)
    }
    setSelection(undefined)
  }

  function argumentLabel(edge: CallEdgeData) {
    if (!openIds.includes(edge.targetId)) return ''
    const method = callGraph.nodes.find(node => node.id === edge.targetId)
    return edge.arguments.map(argument => {
      const parameter = method?.parameters.find(item => item.name === argument.parameterName)
      return `${parameter?.type ?? ''} ${argument.parameterName} = ${argument.value}`.trim()
    }).join('\n')
  }

  return <div ref={container} id="visualSection" tabIndex={-1}
    className="relative h-full w-full overflow-hidden focus:outline-none [contain:paint]" {...range.handlers}
    onPointerDown={event => {
      if (event.target instanceof SVGSVGElement && event.target.id === 'graph-layer') range.handlers.onPointerDown(event)
    }}
    onKeyDown={event => { if (event.key === 'Escape' && !range.cancel()) setSelection(undefined) }}>
    {selectedIds.length >= 2 && <button type="button" id="chunk-create"
      disabled={!!selectedPad && !entryId}
      className="absolute top-[16px] right-[16px] z-[3] max-w-[calc(100%-32px)] cursor-pointer rounded-lg border border-blue-600 bg-blue-600 px-4 py-2 text-xl leading-normal text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      onClick={createChunk}>まとめる</button>}
    {padSelectedIds.length >= 2 && !entryId && <p role="status" className="absolute top-[68px] right-[16px] z-[3] rounded bg-white px-2 py-1 text-sm">
      連続する処理を選択してください。分岐やループを選ぶときは本体も含めてください。
    </p>}
    <CallGraph graph={{ methods, chunks, collapsed, positions, dragHandlers }} nodes={callGraph.nodes}
      selectedIds={graphSelectedIds} onSelect={toggleSelection}
      onOpenPad={togglePad} onExpand={chunk => {
        graph.expandChunk(chunk)
        setSelection(undefined)
      }}>
      {callEdges.map(({ edge, sourceId, targetId, padNodeId, targetWidth, isAggregated }) => {
        const anchor = positions.get(sourceId)
        const target = positions.get(targetId)
        if (!anchor || !target) return null
        const node = padNodeId && views.get(sourceId)?.bounds.get(padNodeId)
        const source = node ? { x: anchor.x + node.x + node.width, y: anchor.y + node.y } : anchor
        return <CallGraphEdge key={edge.id} edgeId={edge.id} sourceId={padNodeId ?? sourceId} targetId={targetId}
          source={source} target={methodBoundary(source, target, targetWidth)}
          argumentLabel={isAggregated ? '' : argumentLabel(edge)} />
      })}
    </CallGraph>
    <svg id="pad-layer" className="pointer-events-none absolute inset-0 h-full w-full" aria-label="PAD">
      {openIds.map(methodId => {
        const anchor = positions.get(methodId)
        const pad = views.get(methodId)
        return anchor && pad && <PadDiagram key={methodId} methodId={methodId} view={pad} x={anchor.x} y={anchor.y}
          selectedIds={selectedPad === pad ? padSelectedIds : noSelection}
          onSelect={id => toggleSelection(id, methodId)} onExpand={id => {
            pads.expandChunk(id)
            setSelection(undefined)
          }} />
      })}
    </svg>
    {range.rectangle && <div aria-hidden="true" data-selection-rectangle=""
      className="pointer-events-none absolute z-[2] border border-blue-600 bg-blue-600/15" style={range.rectangle} />}
  </div>
}
