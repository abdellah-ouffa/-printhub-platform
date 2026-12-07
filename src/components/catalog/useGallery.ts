import { useState, type KeyboardEvent } from 'react'

const VERTICAL_STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 }

export function arrowStep(event: KeyboardEvent<HTMLElement>): number {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return 0
  const isRtl = getComputedStyle(event.currentTarget).direction === 'rtl'
  return (event.key === 'ArrowRight') === isRtl ? -1 : 1
}

export function useGallery(total: number) {
  const [selected, setSelected] = useState(0)
  const [previewed, setPreviewed] = useState<number | null>(null)

  const select = (index: number) => {
    setSelected((index + total) % total)
    setPreviewed(null)
  }

  const keyboardTarget = (event: KeyboardEvent<HTMLElement>, index: number): number | null => {
    if (event.key === 'Home') return 0
    if (event.key === 'End') return total - 1
    const step = arrowStep(event) || VERTICAL_STEPS[event.key] || 0
    return step ? (index + step + total) % total : null
  }

  return { selected, shown: previewed ?? selected, select, setPreviewed, keyboardTarget }
}
