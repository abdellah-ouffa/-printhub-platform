import { useCallback, useEffect, useState, type RefObject } from 'react'

export type Hold = 'hover' | 'focus' | 'drag' | 'offscreen' | 'hidden'

type Holds = { holds: readonly Hold[]; setHold: (hold: Hold, active: boolean) => void }

export function useHolds(target: RefObject<HTMLElement | null>, visibleRatio = 0): Holds {
  const [holds, setHolds] = useState<readonly Hold[]>([])

  const setHold = useCallback((hold: Hold, active: boolean) => {
    setHolds((current) => {
      if (current.includes(hold) === active) return current
      return active ? [...current, hold] : current.filter((entry) => entry !== hold)
    })
  }, [])

  useEffect(() => {
    const element = target.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => setHold('offscreen', !entry.isIntersecting)),
      { threshold: visibleRatio },
    )
    const updateVisibility = () => setHold('hidden', document.hidden)
    observer.observe(element)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [target, visibleRatio, setHold])

  return { holds, setHold }
}
