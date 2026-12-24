import { useMemo, useState } from 'react'
import type { PadDiagramData } from '../models/diagram'
import { createPadViews } from '../models/padChunks'
import type { PadChunk } from '../models/padChunks'

const noLabels: ReadonlyMap<string, string> = new Map()

export function usePadDiagrams(diagrams: readonly PadDiagramData[], graphSignature: string, singleMethodId?: string) {
  const [open, setOpen] = useState<{ graphSignature: string; ids: string[] }>()
  const [chunks, setChunks] = useState<PadChunk[]>([])
  const [edits, setEdits] = useState<{ diagrams: typeof diagrams; labels: ReadonlyMap<string, string> }>()
  const labels = edits?.diagrams === diagrams ? edits.labels : noLabels
  const defaultIds = useMemo(() => singleMethodId ? [singleMethodId] : [], [singleMethodId])
  const openIds = open?.graphSignature === graphSignature ? open.ids : defaultIds
  const views = useMemo(() => createPadViews(diagrams, chunks, labels), [diagrams, chunks, labels])

  function toggle(methodId: string) {
    setOpen(previous => {
      const ids = previous?.graphSignature === graphSignature ? previous.ids : defaultIds
      return { graphSignature, ids: ids.includes(methodId) ? ids.filter(id => id !== methodId) : [...ids, methodId] }
    })
  }

  function close(methodIds: readonly string[]) {
    setOpen({ graphSignature, ids: openIds.filter(id => !methodIds.includes(id)) })
  }

  function createChunk(methodId: string, entryId: string, label: string, ids: readonly string[]) {
    const view = views.get(methodId)
    if (!view) return
    setChunks(previous => [
      ...previous.filter(chunk => views.get(chunk.methodId)?.signature === chunk.signature),
      { id: `pad-chunk:${entryId}`, label, entryId, signature: view.signature, memberNodeIds: ids,
        methodId, diagramType: 'pad', collapsed: true },
    ])
  }

  function setChunkCollapsed(id: string, collapsed: boolean) {
    setChunks(previous => previous.map(chunk => chunk.id === id ? { ...chunk, collapsed } : chunk))
  }

  function renameNode(id: string, label: string) {
    setEdits(previous => ({ diagrams, labels: new Map(previous?.diagrams === diagrams ? previous.labels : noLabels).set(id, label) }))
  }

  function renameChunk(id: string, label: string) {
    setChunks(previous => previous.map(chunk => chunk.id === id ? { ...chunk, label } : chunk))
  }

  return { views, openIds, toggle, close, createChunk, setChunkCollapsed, renameNode, renameChunk }
}
