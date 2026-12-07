'use client'

import { useEffect } from 'react'
import { useReducedMotion } from './hooks/useMediaQuery'

export function MotionPreference() {
  const isReduced = useReducedMotion()
  useEffect(() => {
    document.documentElement.classList.toggle('motion-ready', !isReduced)
  }, [isReduced])
  return null
}
