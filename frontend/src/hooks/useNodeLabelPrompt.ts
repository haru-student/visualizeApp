import { useEffect, useRef } from 'react'
import type { KeyboardEvent, MouseEvent } from 'react'

export function useNodeLabelPrompt(diagram: object) {
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [diagram])

  return (label: string, onRename: (value: string) => void, onSelect?: () => void, onOpen?: () => void) => {
    function rename() {
      const initial = label.replace(/\r?\n/g, ' ')
      const value = window.prompt('ノードのラベルを入力してください', initial)?.trim()
      if (value && value !== initial.trim()) onRename(value)
    }

    return {
      'aria-keyshortcuts': 'F2',
      onClick(event: MouseEvent) {
        window.clearTimeout(timer.current)
        if (event.ctrlKey || event.metaKey) onSelect?.()
        else if (event.detail <= 1) {
          // ダブルクリックがあるノードでは、2回目のクリックを待ってから入力欄を開く。
          if (onOpen && event.detail === 1) timer.current = window.setTimeout(rename, 300)
          else rename()
        }
      },
      onDoubleClick(event: MouseEvent) {
        window.clearTimeout(timer.current)
        if (!event.ctrlKey && !event.metaKey) onOpen?.()
      },
      onKeyDown(event: KeyboardEvent) {
        if (event.key === 'F2') {
          event.preventDefault()
          window.clearTimeout(timer.current)
          rename()
        } else if (event.key === ' ' && onSelect) {
          event.preventDefault()
          onSelect()
        } else if (event.key === 'Enter') {
          event.preventDefault()
          window.clearTimeout(timer.current)
          if (event.ctrlKey || event.metaKey) onSelect?.()
          else (onOpen ?? onSelect)?.()
        }
      },
    }
  }
}
