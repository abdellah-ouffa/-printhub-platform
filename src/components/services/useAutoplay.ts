import { useEffect, useState, type RefObject } from 'react'

const QUERY = '(min-width: 1001px) and (hover: hover) and (prefers-reduced-motion: no-preference)'

export function useAutoplay(
  root: RefObject<HTMLElement | null>,
  ids: number[],
  isStopped: boolean,
  delay: number,
): number | null {
  const [current, setCurrent] = useState<number | null>(null)
  const key = ids.join(',')

  useEffect(() => {
    const element = root.current
    const list = key ? key.split(',').map(Number) : []
    if (isStopped || !element || list.length < 2 || !window.matchMedia(QUERY).matches) return
    let timer = 0
    let position = 0
    const step = () => {
      position = (position + 1) % list.length
      setCurrent(list[position] ?? null)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearInterval(timer)
        if (entry?.isIntersecting) timer = window.setInterval(step, delay)
      },
      { threshold: 0.6 },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      window.clearInterval(timer)
      setCurrent(null)
    }
  }, [root, key, isStopped, delay])

  return isStopped ? null : current
}
