import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react'
import type { Hold } from '../hooks/useHolds'

const ACCELERATION_SECONDS = 0.6
const BRAKING_SECONDS = 0.3
const STOP_BELOW_SPEED = 2
const LONGEST_FRAME_SECONDS = 0.05
const DRAG_THRESHOLD = 8
const TOUCH_RESUME_MS = 1600
const REVEAL_MARGIN = 32

type RailElements = {
  viewport: RefObject<HTMLDivElement | null>
  track: RefObject<HTMLDivElement | null>
  list: RefObject<HTMLUListElement | null>
}
type RailOptions = RailElements & {
  isEnabled: boolean
  isPaused: boolean
  isReversed: boolean
  speed: number
  holds: readonly Hold[]
  setHold: (hold: Hold, active: boolean) => void
}
type Drag = { pointerId: number; x: number; y: number; from: number; hasMoved: boolean }

const isInstantStop = (holds: readonly Hold[]) => holds.some((hold) => hold !== 'hover')

export function useLogoRail({
  viewport,
  track,
  list,
  isEnabled,
  isPaused,
  isReversed,
  speed,
  holds,
  setHold,
}: RailOptions) {
  const offset = useRef(0)
  const velocity = useRef(0)
  const drag = useRef<Drag | null>(null)
  const ignoreNextClick = useRef(false)
  const resumeTimer = useRef<number | undefined>(undefined)
  const [isDragging, setIsDragging] = useState(false)

  const moveTo = useCallback(
    (value: number) => {
      const loopWidth = list.current?.offsetWidth ?? 0
      if (!track.current || !loopWidth) return
      offset.current = ((value % loopWidth) + loopWidth) % loopWidth
      const forward = getComputedStyle(track.current).direction === 'rtl' ? 1 : -1
      const distance = isReversed
        ? forward * (loopWidth - offset.current)
        : forward * offset.current
      track.current.style.transform = `translate3d(${distance}px, 0, 0)`
    },
    [list, track, isReversed],
  )

  useEffect(() => {
    if (!isEnabled) {
      offset.current = 0
      velocity.current = 0
      track.current?.style.removeProperty('transform')
      return
    }
    const targetSpeed = isPaused || holds.length > 0 ? 0 : speed
    if (isInstantStop(holds)) {
      velocity.current = 0
      return
    }
    let previous = performance.now()
    let frame = requestAnimationFrame(function advance(now) {
      const seconds = Math.min(LONGEST_FRAME_SECONDS, Math.max(0, (now - previous) / 1000))
      previous = now
      const response = targetSpeed ? ACCELERATION_SECONDS : BRAKING_SECONDS
      velocity.current += (targetSpeed - velocity.current) * (1 - Math.exp(-seconds / response))
      if (!targetSpeed && velocity.current < STOP_BELOW_SPEED) {
        velocity.current = 0
        return
      }
      moveTo(offset.current + velocity.current * seconds)
      frame = requestAnimationFrame(advance)
    })
    return () => cancelAnimationFrame(frame)
  }, [isEnabled, isPaused, speed, holds, moveTo, track])

  useEffect(() => () => window.clearTimeout(resumeTimer.current), [])

  const reveal = (item: HTMLElement) => {
    if (!isEnabled || !viewport.current || !list.current) return
    const isRtl = getComputedStyle(item).direction === 'rtl'
    const start = isRtl
      ? list.current.offsetWidth - item.offsetLeft - item.offsetWidth
      : item.offsetLeft
    const lowest = Math.max(
      0,
      start + item.offsetWidth + REVEAL_MARGIN - viewport.current.clientWidth,
    )
    const highest = Math.max(lowest, start - REVEAL_MARGIN)
    const loopWidth = list.current.offsetWidth
    const shown = isReversed ? loopWidth - offset.current : offset.current
    const target = Math.min(Math.max(shown, lowest), highest)
    moveTo(isReversed ? loopWidth - target : target)
  }

  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if (!isEnabled || event.button > 0) return
    window.clearTimeout(resumeTimer.current)
    ignoreNextClick.current = false
    setHold('drag', true)
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      from: offset.current,
      hasMoved: false,
    }
  }

  const continueDrag = (event: PointerEvent<HTMLElement>) => {
    const current = drag.current
    if (!current || current.pointerId !== event.pointerId) return
    const distance = event.clientX - current.x
    if (!current.hasMoved) {
      const isHorizontal = Math.abs(distance) >= Math.abs(event.clientY - current.y)
      if (Math.abs(distance) < DRAG_THRESHOLD || !isHorizontal) return
      current.hasMoved = true
      event.currentTarget.setPointerCapture(event.pointerId)
      setIsDragging(true)
    }
    const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl'
    const pull = isRtl ? distance : -distance
    moveTo(current.from + (isReversed ? -pull : pull))
  }

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    ignoreNextClick.current = drag.current.hasMoved
    drag.current = null
    setIsDragging(false)
    const delay = event.pointerType === 'mouse' ? 0 : TOUCH_RESUME_MS
    resumeTimer.current = window.setTimeout(() => setHold('drag', false), delay)
  }

  const shouldIgnoreClick = () => {
    const ignored = ignoreNextClick.current
    ignoreNextClick.current = false
    return ignored
  }

  return { isDragging, reveal, startDrag, continueDrag, endDrag, shouldIgnoreClick }
}
