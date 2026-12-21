import type { CallEdgeData } from './diagram'

export function projectCalls(edges: readonly CallEdgeData[], owners: ReadonlyMap<string, { id: string; width: number }>,
  openIds: readonly string[] = [], padOwners?: ReadonlyMap<string, string>) {
  const aggregated = new Set<string>()
  return edges.flatMap(edge => {
    const sourceChunk = owners.get(edge.sourceId)
    const targetChunk = owners.get(edge.targetId)
    if (sourceChunk && sourceChunk === targetChunk) return []
    const sourceId = sourceChunk?.id ?? edge.sourceId
    const targetId = targetChunk?.id ?? edge.targetId
    const padOwner = padOwners?.get(edge.padNodeId)
    const padNodeId = !sourceChunk && openIds.includes(sourceId) ? padOwner ?? edge.padNodeId : undefined
    const isAggregated = !!(sourceChunk || targetChunk || (padNodeId && padOwner))
    if (isAggregated) {
      const key = JSON.stringify([padNodeId ?? sourceId, targetId])
      if (aggregated.has(key)) return []
      aggregated.add(key)
    }
    return [{ edge, sourceId, targetId, padNodeId, targetWidth: targetChunk?.width, isAggregated }]
  })
}
