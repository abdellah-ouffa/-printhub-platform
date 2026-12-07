import { useEffect, useRef } from 'react'

type PlaybackOptions = {
  isRunning: boolean
  position: number
  intervalMs: number
  onProgress: (ratio: number) => void
  onComplete: () => void
}

export function usePlayback({
  isRunning,
  position,
  intervalMs,
  onProgress,
  onComplete,
}: PlaybackOptions): void {
  const elapsed = useRef(0)
  const callbacks = useRef({ onProgress, onComplete })

  useEffect(() => {
    callbacks.current = { onProgress, onComplete }
  })

  useEffect(() => {
    elapsed.current = 0
    callbacks.current.onProgress(0)
  }, [position])

  useEffect(() => {
    if (!isRunning) return
    let previous: number | null = null
    let frame = requestAnimationFrame(function advance(now) {
      if (previous !== null) elapsed.current += now - previous
      previous = now
      if (elapsed.current >= intervalMs) {
        elapsed.current = 0
        callbacks.current.onComplete()
      } else {
        callbacks.current.onProgress(elapsed.current / intervalMs)
      }
      frame = requestAnimationFrame(advance)
    })
    return () => cancelAnimationFrame(frame)
  }, [isRunning, intervalMs])
}
