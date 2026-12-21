import { GraphNodeFrame } from './GraphNodeFrame'
import type { ChunkNodeProps } from './types'

export function ChunkNode({ label, memberNodeIds, diagramType, width = 120, ...props }: ChunkNodeProps) {
  return <GraphNodeFrame
    {...props}
    label={label}
    width={width}
    kind="chunk"
    cornerRadius={diagramType === 'pad' ? 0 : undefined}
    data-member-node-ids={JSON.stringify(memberNodeIds)}
    data-diagram-type={diagramType}
  />
}
