import { useEffect, useState, type RefObject } from 'react'

const HIDE_AFTER = 10
const SHOW_AFTER = 28
const SCROLLED_AFTER = 8

type HeaderState = { isHidden: boolean; isScrolled: boolean }

export function useHeaderVisibility(header: RefObject<HTMLElement | null>) {
  const [state, setState] = useState<HeaderState>({ isHidden: false, isScrolled: false })

  useEffect(() => {
    const element = header.current
    if (!element) return
    document.documentElement.classList.add('header-smart')
    let lastPosition = Math.max(0, window.scrollY)
    let travelled = 0
    let frame = 0

    const isPinned = (position: number) =>
      position <= element.offsetHeight * 2 ||
      element.contains(document.activeElement) ||
      document.querySelector('dialog[open]') !== null

    const update = () => {
      frame = 0
      const position = Math.max(0, window.scrollY)
      const movement = position - lastPosition
      lastPosition = position
      const isScrolled = position > SCROLLED_AFTER
      if (isPinned(position)) {
        travelled = 0
        setState({ isHidden: false, isScrolled })
        return
      }
      if (movement === 0) return
      travelled = Math.sign(movement) === Math.sign(travelled) ? travelled + movement : movement
      setState((current) => {
        if (travelled > HIDE_AFTER) return { isHidden: true, isScrolled }
        if (travelled < -SHOW_AFTER) return { isHidden: false, isScrolled }
        return { ...current, isScrolled }
      })
    }
    const requestUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    requestUpdate()
    window.addEventListener('scroll', requestUpdate, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', requestUpdate)
    }
  }, [header])

  const reveal = () => setState((current) => ({ ...current, isHidden: false }))
  return { ...state, reveal }
}
