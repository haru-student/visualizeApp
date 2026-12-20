import type { NodeBounds, PadDiagramData } from '../models/diagram'
import { PadNode } from './nodes'

interface PadDiagramProps {
  diagram: PadDiagramData
  bounds: Map<string, NodeBounds>
  x: number
  y: number
}

export function PadDiagram({ diagram, bounds, x, y }: PadDiagramProps) {
  if (!diagram.nodes.length) return null
  return <g className="pad-content [&_text]:fill-black" data-method-id={diagram.methodId} transform={`translate(${x},${y})`}>
    <line x1={0} y1={20} x2={0} y2={50} stroke="black" />
    {diagram.edges.map(edge => {
      const source = bounds.get(edge.sourceId)
      const target = bounds.get(edge.targetId)
      if (!source || !target) return null
      const sx = source.x + (edge.branch === 'body' ? source.width
        : edge.branch === 'next' ? 0 : source.width / 2)
      const sy = source.y + (edge.branch === 'body' ? source.height / 2
        : edge.branch === 'true' ? 0 : source.height)
      return <line key={edge.id} data-edge-id={edge.id} x1={sx} y1={sy} x2={target.x} y2={target.y} stroke="black" />
    })}
    {diagram.nodes.map(node => {
      const label = node.type === 'loop' && node.label.includes('\n')
        ? node.label.replace(/^.*?([@\p{L}_][\p{L}\p{N}_]*\s*=)/u, '$1') : node.label
      const props = { nodeId: node.id, label, ...bounds.get(node.id)! }
      return node.type === 'normal'
        ? <PadNode key={node.id} {...props} type="normal" callTarget={node.callTargetId ? { methodId: node.callTargetId } : undefined} />
        : <PadNode key={node.id} {...props} {...node} label={label} />
    })}
  </g>
}
