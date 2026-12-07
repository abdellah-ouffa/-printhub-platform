import { useEffect, useState, type RefObject } from 'react'
import { copiesToFill } from '@/domains/clients/logoRows'

export function useCopies(
  viewport: RefObject<HTMLElement | null>,
  list: RefObject<HTMLElement | null>,
): number {
  const [copies, setCopies] = useState(1)

  useEffect(() => {
    const outer = viewport.current
    const inner = list.current
    if (!outer || !inner) return
    const observer = new ResizeObserver(() =>
      setCopies(copiesToFill(inner.offsetWidth, outer.clientWidth)),
    )
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [viewport, list])

  return copies
}
