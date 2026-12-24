import type { ReactNode } from 'react'
import type { MethodData } from '../models/diagram'
import type { useCallGraph } from '../hooks/useCallGraph'
import { useNodeLabelPrompt } from '../hooks/useNodeLabelPrompt'
import { CallGraphNode, ChunkNode } from './nodes'

type Graph = ReturnType<typeof useCallGraph>

interface CallGraphProps {
  graph: Pick<Graph, 'methods' | 'chunks' | 'collapsed' | 'positions' | 'dragHandlers'>
  nodes: readonly MethodData[]
  selectedIds: readonly string[]
  onSelect: (id: string) => void
  onOpenPad: (id: string) => void
  onExpand: Graph['expandChunk']
  onRenameMethod: Graph['renameMethod']
  onRenameChunk: Graph['renameChunk']
  children: ReactNode
}

export function CallGraph({ graph, nodes, selectedIds, onSelect, onOpenPad, onExpand, onRenameMethod, onRenameChunk, children }: CallGraphProps) {
  const { methods, chunks, collapsed, positions, dragHandlers } = graph
  const labelHandlers = useNodeLabelPrompt(nodes)
  return <svg id="graph-layer" className="absolute inset-0 h-full w-full touch-none" aria-label="コールグラフ">
    {children}
    {methods.map(method => {
      const point = positions.get(method.id)
      if (!point) return null
      const isSelected = selectedIds.includes(method.id)
      const owner = chunks.find(chunk => chunk.memberNodeIds.includes(method.id))
      const methodName = `${method.className}.${method.methodName}`
      return <CallGraphNode key={method.id} nodeId={method.id} label={method.label}
        x={point.x - method.width / 2} y={point.y - 20} width={method.width}
        className="cursor-grab touch-none" role="button" tabIndex={0}
        aria-description={`${methodName}\nクリックでラベルを変更、ダブルクリックでPADを開閉\n${owner ? `チャンク: ${owner.label}` : 'Ctrl / ⌘ + クリックで選択'}`}
        aria-label={`${methodName}のPADを開閉`} aria-pressed={isSelected} selected={isSelected}
        {...labelHandlers(method.label, label => onRenameMethod(method.id, label), () => onSelect(method.id), () => onOpenPad(method.id))}
        {...dragHandlers(method.id)} />
    })}
    {collapsed.map(chunk => {
      const point = positions.get(chunk.id)
      if (!point) return null
      const members = nodes.filter(node => chunk.memberNodeIds.includes(node.id))
      return <ChunkNode key={chunk.id} nodeId={chunk.id} label={chunk.label} diagramType="call-graph" memberNodeIds={chunk.memberNodeIds}
        x={point.x - chunk.width / 2} y={point.y - 20} width={chunk.width} className="cursor-grab touch-none" role="button" tabIndex={0}
        aria-description={[chunk.label, ...members.map(node => `${node.className}.${node.methodName}`), 'クリックでラベルを変更、ダブルクリックで展開'].join('\n')}
        aria-label={`${chunk.label}を展開`}
        {...labelHandlers(chunk.label, label => onRenameChunk(chunk.id, label), undefined, () => onExpand(chunk))}
        {...dragHandlers(chunk.id)} />
    })}
  </svg>
}
