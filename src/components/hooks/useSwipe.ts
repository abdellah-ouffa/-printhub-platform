import { useRef, type PointerEvent } from 'react'

const MINIMUM_DISTANCE = 44

type SwipeOptions = { onSwipe: (step: 1 | -1) => void; onHold?: (active: boolean) => void }

export function useSwipe({ onSwipe, onHold }: SwipeOptions) {
  const start = useRef<{ x: number; y: number } | null>(null)

  const finish = (event: PointerEvent<HTMLElement>, cancelled: boolean) => {
    const origin = start.current
    if (!origin) return
    start.current = null
    onHold?.(false)
    const horizontal = event.clientX - origin.x
    const vertical = event.clientY - origin.y
    const isSwipe =
      Math.abs(horizontal) >= MINIMUM_DISTANCE && Math.abs(horizontal) > Math.abs(vertical)
    if (cancelled || !isSwipe) return
    const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    onSwipe(horizontal < 0 === isRtl ? -1 : 1)
  }

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType === 'mouse') return
      start.current = { x: event.clientX, y: event.clientY }
      onHold?.(true)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => finish(event, false),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => finish(event, true),
  }
}
