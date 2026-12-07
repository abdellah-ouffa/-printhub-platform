'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const SHOW_AFTER_MS = 180
const TRICKLE_MS = 250
const GIVE_UP_MS = 10000
const FADE_MS = 450

function isPageChange(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return false
  }
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link || link.hasAttribute('download')) return false
  if (link.target && link.target !== '_self') return false
  const url = new URL(link.href, window.location.href)
  if (url.origin !== window.location.origin) return false
  return url.pathname !== window.location.pathname || url.search !== window.location.search
}

export function NavigationProgress() {
  const pathname = usePathname()
  const [progress, setProgress] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  const firstPath = useRef(pathname)

  const clearTimers = () => {
    timers.current.forEach((timer) => {
      window.clearTimeout(timer)
      window.clearInterval(timer)
    })
    timers.current = []
  }

  useEffect(() => {
    const finish = () => {
      clearTimers()
      setProgress((current) => {
        if (current === null) return null
        timers.current.push(window.setTimeout(() => setProgress(null), FADE_MS))
        return 1
      })
    }
    const start = () => {
      clearTimers()
      timers.current.push(
        window.setTimeout(() => {
          setProgress(0.08)
          timers.current.push(
            window.setInterval(
              () =>
                setProgress((current) =>
                  current === null ? null : current + (0.9 - current) * 0.1,
                ),
              TRICKLE_MS,
            ),
          )
        }, SHOW_AFTER_MS),
        window.setTimeout(finish, GIVE_UP_MS),
      )
    }
    const onClick = (event: MouseEvent) => isPageChange(event) && start()
    document.addEventListener('click', onClick)
    window.addEventListener('popstate', start)
    return () => {
      document.removeEventListener('click', onClick)
      window.removeEventListener('popstate', start)
      clearTimers()
    }
  }, [])

  useEffect(() => {
    if (pathname === firstPath.current) return
    document.documentElement.dataset.navigated = ''
    clearTimers()
    setProgress((current) => {
      if (current === null) return null
      timers.current.push(window.setTimeout(() => setProgress(null), FADE_MS))
      return 1
    })
  }, [pathname])

  if (progress === null) return null
  return (
    <div
      className="nav-progress"
      data-done={progress === 1 || undefined}
      style={{ transform: `scaleX(${progress})` }}
      aria-hidden="true"
    />
  )
}
