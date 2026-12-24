import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3'
import type { Simulation, SimulationNodeDatum } from 'd3'

interface LayoutNode { id: string; width: number }
type GraphNode = LayoutNode & SimulationNodeDatum
interface Point { x: number; y: number }
interface LayoutGraph {
  nodes: readonly LayoutNode[]
  edges: readonly { sourceId: string; targetId: string }[]
}

/** コールグラフの配置・リサイズ・ドラッグを管理する。 */
export function useGraphLayout(graph: LayoutGraph) {
  const container = useRef<HTMLDivElement>(null)
  const graphNodes = useRef<GraphNode[]>([])
  const pendingPositions = useRef(new Map<string, Point>())
  const simulation = useRef<Simulation<GraphNode, undefined> | null>(null)
  const drag = useRef<{ id: string; x: number; y: number; pointerX: number; pointerY: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [positions, setPositions] = useState(new Map<string, Point>())

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setViewport({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!viewport.width || !viewport.height) return
    const previous = new Map(graphNodes.current.map(node => [node.id, node]))
    const nodes = graph.nodes.map(item => {
      const old = previous.get(item.id)
      const seed = pendingPositions.current.get(item.id)
      if (seed) return { ...item, ...seed, fx: seed.x, fy: seed.y }
      const node: GraphNode = { ...item, x: old?.x, y: old?.y, fx: old?.fx, fy: old?.fy }
      if (!old && graph.nodes.length === 1) Object.assign(node, { x: 50, y: 30, fx: 50, fy: 30 })
      return node
    })
    pendingPositions.current.clear()
    graphNodes.current = nodes
    const links = graph.edges.map(edge => ({ source: edge.sourceId, target: edge.targetId }))
    const current = forceSimulation(nodes)
      .force('link', forceLink<GraphNode, { source: string | GraphNode; target: string | GraphNode }>(links).id(node => node.id).distance(108))
      .force('charge', forceManyBody().strength(-230))
      .force('center', forceCenter(viewport.width / 2, viewport.height / 2))
      .force('x', forceX(viewport.width / 2).strength(0.025))
      .force('y', forceY(viewport.height / 2).strength(0.025))
      .force('collide', forceCollide<GraphNode>(node => Math.max(64, node.width / 2 + 16)))
      .on('tick', () => {
        for (const node of nodes) constrain(node, viewport)
        setPositions(new Map(nodes.map(node => [node.id, { x: node.x!, y: node.y! }])))
      })
    simulation.current = current
    for (const node of nodes) constrain(node, viewport)
    return () => { current.stop() }
  }, [graph, viewport])

  function publishDrag(id: string, dx: number, dy: number) {
    const node = graphNodes.current.find(node => node.id === id)
    if (!node) return
    node.x = node.fx = dx
    node.y = node.fy = dy
    node.vx = node.vy = 0
    constrain(node, viewport)
    setPositions(new Map(graphNodes.current.map(item => [item.id, { x: item.x!, y: item.y! }])))
  }

  function dragHandlers(id: string) {
    return {
      onPointerDown(event: PointerEvent<SVGGElement>) {
        const point = positions.get(id)
        suppressClick.current = false
        if (event.button !== 0 || event.ctrlKey || event.metaKey || !point) return
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { id, x: point.x, y: point.y, pointerX: event.clientX, pointerY: event.clientY, moved: false }
      },
      onPointerMove(event: PointerEvent<SVGGElement>) {
        const start = drag.current
        if (start?.id !== id) return
        const dx = event.clientX - start.pointerX
        const dy = event.clientY - start.pointerY
        if (!start.moved && Math.hypot(dx, dy) < 4) return
        start.moved = true
        publishDrag(id, start.x + dx, start.y + dy)
      },
      onPointerUp() {
        suppressClick.current = drag.current?.moved ?? false
        drag.current = null
      },
      onPointerCancel() { drag.current = null },
      onClickCapture(event: React.MouseEvent<SVGGElement>) {
        if (!suppressClick.current) return
        suppressClick.current = false
        event.stopPropagation()
      },
    }
  }

  function stop() {
    simulation.current?.stop()
  }

  function placeOnNextLayout(id: string, point: Point) {
    pendingPositions.current.set(id, point)
  }

  return { container, positions, dragHandlers, stop, placeOnNextLayout }
}

function constrain(node: GraphNode, viewport: { width: number; height: number }) {
  const clamp = (value: number, half: number, size: number) => size >= 2 * (half + 12)
    ? Math.max(half + 12, Math.min(size - half - 12, value)) : size / 2
  const x = clamp(node.x!, node.width / 2, viewport.width)
  const y = clamp(node.y!, 20, viewport.height)
  if (x !== node.x) node.vx = 0
  if (y !== node.y) node.vy = 0
  node.x = x
  node.y = y
  if (node.fx != null) node.fx = node.x
  if (node.fy != null) node.fy = node.y
}
