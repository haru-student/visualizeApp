import { GraphNodeFrame } from './GraphNodeFrame'
import type { NodeProps } from './types'

export type CallGraphNodeProps = NodeProps

export function CallGraphNode({ label, ...props }: CallGraphNodeProps) {
  return <GraphNodeFrame {...props} label={label} kind="call-graph" />
}
