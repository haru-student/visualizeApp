import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'

interface Point { x: number; y: number }
interface RangeNode extends Point { id: string; methodId?: string }
interface Rectangle { left: number; top: number; width: number; height: number }

export function useRangeSelection(
  getNodes: () => readonly RangeNode[],
  onSelect: (ids: string[], methodId?: string) => void,
  onStart: () => void,
) {
  const drag = useRef<{ pointerId: number; start: Point; moved: boolean } | null>(null)
  const [rectangle, setRectangle] = useState<Rectangle>()

  function cancel() {
    if (!drag.current) return false
    drag.current = null
    setRectangle(undefined)
    return true
  }

  function update(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current
    if (!active || active.pointerId !== event.pointerId) return
    const end = localPoint(event)
    if (!active.moved) {
      if (Math.hypot(end.x - active.start.x, end.y - active.start.y) < 4) return
      active.moved = true
      onStart()
    }
    return {
      left: Math.min(active.start.x, end.x), top: Math.min(active.start.y, end.y),
      width: Math.abs(active.start.x - end.x), height: Math.abs(active.start.y - end.y),
    }
  }

  return { rectangle, cancel, handlers: {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (drag.current || event.button !== 0) return
      event.currentTarget.focus({ preventScroll: true })
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { pointerId: event.pointerId, start: localPoint(event), moved: false }
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const next = update(event)
      if (next) setRectangle(next)
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const active = drag.current
      if (!active || active.pointerId !== event.pointerId) return
      const area = update(event)
      cancel()
      if (!area) return onSelect([])
      const inside = getNodes().filter(({ x, y }) =>
        x >= area.left && x <= area.left + area.width && y >= area.top && y <= area.top + area.height,
      )
      // 複数の図にまたがる場合は、ドラッグ開始点に最も近いノードの図を選ぶ。
      const distance = (node: Point) => (node.x - active.start.x) ** 2 + (node.y - active.start.y) ** 2
      const [nearest] = inside.sort((a, b) => distance(a) - distance(b))
      onSelect(inside.filter(node => node.methodId === nearest?.methodId).map(node => node.id), nearest?.methodId)
    },
    onPointerCancel: cancelPointer,
    onLostPointerCapture: cancelPointer,
  } }

  function cancelPointer(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === event.pointerId) cancel()
  }
}

function localPoint(event: PointerEvent<HTMLDivElement>): Point {
  const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
  return {
    x: Math.max(0, Math.min(width, event.clientX - left)),
    y: Math.max(0, Math.min(height, event.clientY - top)),
  }
}
