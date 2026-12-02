import { IfPadNode } from './IfPadNode'
import { LoopPadNode } from './LoopPadNode'
import { NormalPadNode } from './NormalPadNode'
import type { PadNodeProps } from './types'

/** 種類による振り分けのみを行い、描画は各コンポーネントに任せる。 */
export function PadNode({ type, ...props }: PadNodeProps) {
  switch (type) {
    case 'if':
      return <IfPadNode {...props} />
    case 'loop':
      return <LoopPadNode {...props} />
    case 'normal':
      return <NormalPadNode {...props} />
  }
}
