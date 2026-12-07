import { useEffect, useRef, useState, type RefObject } from 'react'

const OPEN_DELAY = 180
const SWITCH_DELAY = 90
const CLOSE_DELAY = 280

type Movement = { movementX: number; movementY: number }

export function useHoverMenu(container: RefObject<HTMLElement | null>) {
  const [openId, setOpenId] = useState<number | null>(null)
  const timer = useRef(0)

  const schedule = (id: number | null, delay: number) => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpenId(id), delay)
  }
  const show = (id: number | null) => {
    window.clearTimeout(timer.current)
    setOpenId(id)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (openId === null) return
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setOpenId(null)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const trigger = container.current?.querySelector<HTMLElement>('[aria-expanded="true"]')
      if (container.current?.contains(document.activeElement)) trigger?.focus()
      setOpenId(null)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [openId, container])

  return {
    openId,
    show,
    hoverTab: (id: number) => schedule(id, openId === null ? OPEN_DELAY : SWITCH_DELAY),
    steer: (id: number, { movementX, movementY }: Movement) => {
      const isHeadingToPanel = movementY > 0 && movementY >= Math.abs(movementX)
      if (openId !== null && openId !== id && isHeadingToPanel) schedule(id, OPEN_DELAY)
    },
    keepOpen: () => window.clearTimeout(timer.current),
    leave: () => schedule(null, CLOSE_DELAY),
  }
}
