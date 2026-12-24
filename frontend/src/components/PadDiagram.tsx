import type { PadDiagramData } from '../models/diagram'
import { useNodeLabelPrompt } from '../hooks/useNodeLabelPrompt'
import { padChunkLineRange } from '../models/padChunks'
import type { projectPad } from '../models/padChunks'
import { ChunkNode, PadNode } from './nodes'
import type { HighlightOnHover } from './nodes/types'

interface PadDiagramProps {
  methodId: string
  view: ReturnType<typeof projectPad> & { diagram: PadDiagramData; labels: ReadonlyMap<string, string> }
  selectedIds: readonly string[]
  onSelect: (id: string) => void
  onExpand: (id: string) => void
  onRenameNode: (id: string, label: string) => void
  onRenameChunk: (id: string, label: string) => void
  highlightOnHover: HighlightOnHover
  x: number
  y: number
}

export function PadDiagram({ methodId, view, selectedIds, onSelect, onExpand, onRenameNode, onRenameChunk, highlightOnHover, x, y }: PadDiagramProps) {
  const { nodes, edges, collapsed, bounds, labels } = view
  const labelHandlers = useNodeLabelPrompt(view.diagram)
  if (!nodes.length && !collapsed.length) return null
  return <g className="pad-content [&_text]:fill-black" data-method-id={methodId} transform={`translate(${x},${y})`}>
    <line x1={0} y1={20} x2={0} y2={50} stroke="black" />
    {edges.map(edge => {
      const source = bounds.get(edge.sourceId)
      const target = bounds.get(edge.targetId)
      if (!source || !target) return null
      const sx = source.x + (edge.branch === 'body' ? source.width
        : edge.branch === 'next' ? 0 : source.width / 2)
      const sy = source.y + (edge.branch === 'body' ? source.height / 2
        : edge.branch === 'true' ? 0 : source.height)
      return <line key={edge.id} data-edge-id={edge.id} data-source-id={edge.sourceId} data-target-id={edge.targetId}
        x1={sx} y1={sy} x2={target.x} y2={target.y} stroke="black" />
    })}
    {nodes.map(node => {
      const label = labels.get(node.id) ?? node.label
      const isSelected = selectedIds.includes(node.id)
      const line = node.lineNumber
      const props = { nodeId: node.id, label, ...bounds.get(node.id)!, selected: isSelected,
        className: 'pointer-events-auto cursor-pointer', role: 'button', tabIndex: 0,
        'aria-label': label, 'aria-pressed': isSelected, 'aria-description': 'クリックでラベルを変更、Ctrl / ⌘ + クリックで選択',
        ...highlightOnHover(line === undefined ? undefined : { startLine: line, endLine: line }),
        ...labelHandlers(label, value => onRenameNode(node.id, value), () => onSelect(node.id)) }
      if (node.type === 'normal') {
        return <PadNode key={node.id} {...props} type="normal" callTarget={node.callTargetId ? { methodId: node.callTargetId } : undefined} />
      }
      return node.type === 'loop'
        ? <PadNode key={node.id} {...props} type="loop" isDoWhile={node.isDoWhile} />
        : <PadNode key={node.id} {...props} type="if" />
    })}
    {collapsed.map(chunk => <ChunkNode key={chunk.id} nodeId={chunk.id} label={chunk.label} {...bounds.get(chunk.id)!}
      diagramType="pad" memberNodeIds={chunk.memberNodeIds} className="pointer-events-auto cursor-pointer"
      role="button" tabIndex={0} aria-label={`${chunk.label}を展開`} aria-description="クリックでラベルを変更、ダブルクリックで展開"
      {...highlightOnHover(padChunkLineRange(view.diagram, chunk.memberNodeIds))}
      {...labelHandlers(chunk.label, value => onRenameChunk(chunk.id, value), undefined, () => onExpand(chunk.id))} />)}
  </g>
}
