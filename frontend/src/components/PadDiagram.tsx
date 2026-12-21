import type { KeyboardEvent, MouseEvent } from 'react'
import type { projectPad } from '../models/padChunks'
import { ChunkNode, PadNode } from './nodes'

interface PadDiagramProps {
  methodId: string
  view: ReturnType<typeof projectPad>
  selectedIds: readonly string[]
  onSelect: (id: string) => void
  onExpand: (id: string) => void
  x: number
  y: number
}

export function PadDiagram({ methodId, view, selectedIds, onSelect, onExpand, x, y }: PadDiagramProps) {
  const { nodes, edges, collapsed, bounds } = view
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
      const label = node.type === 'loop' && node.label.includes('\n')
        ? node.label.replace(/^.*?([@\p{L}_][\p{L}\p{N}_]*\s*=)/u, '$1') : node.label
      const isSelected = selectedIds.includes(node.id)
      const props = { nodeId: node.id, label, ...bounds.get(node.id)!, selected: isSelected,
        ...selectionHandlers(node.id, label, isSelected, onSelect) }
      return node.type === 'normal'
        ? <PadNode key={node.id} {...props} type="normal" callTarget={node.callTargetId ? { methodId: node.callTargetId } : undefined} />
        : <PadNode key={node.id} {...props} {...node} label={label} />
    })}
    {collapsed.map(chunk => <ChunkNode key={chunk.id} nodeId={chunk.id} label={chunk.label} {...bounds.get(chunk.id)!}
      diagramType="pad" memberNodeIds={chunk.memberNodeIds} className="pointer-events-auto cursor-pointer"
      role="button" tabIndex={0} aria-label={`${chunk.label}を展開`} aria-description="ダブルクリックで展開"
      onDoubleClick={event => { if (!event.ctrlKey && !event.metaKey) onExpand(chunk.id) }}
      onKeyDown={event => { if (event.key === 'Enter') onExpand(chunk.id) }} />)}
  </g>
}

function selectionHandlers(id: string, label: string, selected: boolean, onSelect: (id: string) => void) {
  return {
    className: 'pointer-events-auto cursor-pointer', role: 'button', tabIndex: 0,
    'aria-label': label, 'aria-pressed': selected, 'aria-description': 'Ctrl / ⌘ + クリックで選択',
    onClick: (event: MouseEvent) => { if (event.ctrlKey || event.metaKey) onSelect(id) },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault()
        onSelect(id)
      }
    },
  }
}
