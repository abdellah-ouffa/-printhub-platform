'use client'

import { useEffect, useRef, type ReactNode } from 'react'

const REVEAL_THRESHOLD = 0.12
const clampToUnit = (value: number) => Math.max(-1, Math.min(1, value))

type MotionFrameProps = {
  className: string
  children: ReactNode
  region?: string
  badge?: string
}

function followPointer(frame: HTMLElement, badge: HTMLElement | null, event: PointerEvent): void {
  const box = frame.getBoundingClientRect()
  const x = event.clientX - box.left
  const y = event.clientY - box.top
  const isInside = x >= 0 && x <= box.width && y >= 0 && y <= box.height
  frame.classList.add('is-hovered')
  frame.classList.toggle('is-pointing', isInside)
  frame.style.setProperty('--mx', clampToUnit((x / box.width - 0.5) * 2).toFixed(3))
  frame.style.setProperty('--my', clampToUnit((y / box.height - 0.5) * 2).toFixed(3))
  if (badge) badge.style.transform = `translate3d(${x}px, ${y}px, 0)`
}

function releasePointer(frame: HTMLElement): void {
  frame.classList.remove('is-hovered', 'is-pointing')
  frame.style.setProperty('--mx', '0')
  frame.style.setProperty('--my', '0')
}

export function MotionFrame({ className, children, region, badge }: MotionFrameProps) {
  const frameRef = useRef<HTMLSpanElement>(null)
  const badgeRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const pointerArea = (region ? frame.closest<HTMLElement>(region) : null) ?? frame
    const move = (event: PointerEvent) => {
      const canMove = window.matchMedia(
        '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
      ).matches
      if (event.pointerType === 'mouse' && canMove) followPointer(frame, badgeRef.current, event)
    }
    const leave = () => releasePointer(frame)
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        frame.classList.add('is-revealed')
        observer.disconnect()
      },
      { threshold: REVEAL_THRESHOLD },
    )
    observer.observe(frame)
    pointerArea.addEventListener('pointermove', move)
    pointerArea.addEventListener('pointerleave', leave)
    return () => {
      observer.disconnect()
      pointerArea.removeEventListener('pointermove', move)
      pointerArea.removeEventListener('pointerleave', leave)
    }
  }, [region])

  return (
    <span ref={frameRef} className={className}>
      {children}
      {badge && (
        <span ref={badgeRef} className="cursor-badge" aria-hidden="true">
          <span className="cursor-badge__dot">{badge}</span>
        </span>
      )}
    </span>
  )
}
