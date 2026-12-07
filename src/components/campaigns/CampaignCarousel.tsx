'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { CampaignSlide } from '@/domains/campaigns/queries'
import type { Messages } from '@/messages'
import { useHolds } from '../hooks/useHolds'
import { useIsHydrated } from '../hooks/useIsHydrated'
import { useReducedMotion } from '../hooks/useMediaQuery'
import { useSwipe } from '../hooks/useSwipe'
import { InkDots } from '../InkDots'
import { CampaignControls } from './CampaignControls'
import { CampaignSlidePanel } from './CampaignSlidePanel'
import { usePlayback } from './usePlayback'

const INTERVAL_MS = 7000
const SLIDE_MS = 750
const VISIBLE_RATIO = 0.35
const STAGE_ID = 'campaigns-stage'

type Position = { index: number; leaving: number | null; step: 1 | -1 }
type PlaybackChoice = 'automatic' | 'playing' | 'stopped'

type CampaignCarouselProps = { slides: CampaignSlide[]; text: Messages['campaigns'] }

export function CampaignCarousel({ slides, text }: CampaignCarouselProps) {
  const rootRef = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const panels = useRef(new Map<number, HTMLDivElement>())
  const isHydrated = useIsHydrated()
  const isReduced = useReducedMotion()
  const { holds, setHold } = useHolds(rootRef, VISIBLE_RATIO)
  const [position, setPosition] = useState<Position>({ index: 0, leaving: null, step: 1 })
  const [choice, setChoice] = useState<PlaybackChoice>('automatic')

  const hasSeveral = slides.length > 1
  const isPlaying = hasSeveral && (choice === 'playing' || (choice === 'automatic' && !isReduced))
  const blockingHolds =
    choice === 'playing' ? holds.filter((hold) => hold !== 'hover' && hold !== 'focus') : holds
  const isRunning = isPlaying && blockingHolds.length === 0

  const show = (target: number, step: 1 | -1) =>
    setPosition((current) => {
      const index = (target + slides.length) % slides.length
      return index === current.index ? current : { index, leaving: current.index, step }
    })

  const navigate = (target: number, step: 1 | -1) => {
    setChoice('stopped')
    show(target, step)
  }

  useLayoutEffect(() => {
    const { index, leaving, step } = position
    const entering = panels.current.get(index)
    const exiting = leaving === null ? undefined : panels.current.get(leaving)
    if (!entering || !exiting) return
    const settle = () => setPosition((current) => ({ ...current, leaving: null }))
    const isRtl = getComputedStyle(entering).direction === 'rtl'
    const distance = (isRtl ? -100 : 100) * step
    const timing = { duration: isReduced ? 1 : SLIDE_MS, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }
    const entrance = entering.animate(
      [{ transform: `translateX(${distance}%)` }, { transform: 'translateX(0)' }],
      timing,
    )
    const exit = exiting.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${-distance}%)` }],
      timing,
    )
    entrance.onfinish = settle
    return () => {
      entrance.cancel()
      exit.cancel()
    }
  }, [position, isReduced])

  usePlayback({
    isRunning,
    position: position.index,
    intervalMs: INTERVAL_MS,
    onProgress: (ratio) => progressRef.current?.style.setProperty('--progress', ratio.toFixed(4)),
    onComplete: () => show(position.index + 1, 1),
  })

  const swipe = useSwipe({
    onSwipe: (step) => hasSeveral && navigate(position.index + step, step),
    onHold: (active) => setHold('drag', active),
  })

  return (
    <section
      ref={rootRef}
      id="campaigns"
      className={`campaigns${isHydrated ? ' is-enhanced' : ''}${hasSeveral ? '' : ' campaigns--single'}`}
      aria-roledescription={text.role}
      aria-labelledby="campaigns-label"
      data-playing={isPlaying}
      data-running={isRunning}
      data-index={position.index}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHold('hover', true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setHold('hover', false)}
      onFocus={() => setHold('focus', true)}
      onBlur={(event) =>
        !event.currentTarget.contains(event.relatedTarget) && setHold('focus', false)
      }
    >
      <div className="campaigns__bar" ref={progressRef}>
        <div className="wrap">
          <h2 className="campaigns__label caps" id="campaigns-label">
            <InkDots />
            {text.label}
          </h2>
          {hasSeveral && (
            <CampaignControls
              stageId={STAGE_ID}
              slides={slides}
              index={position.index}
              isPlaying={isPlaying}
              text={text}
              onToggle={() => setChoice(isPlaying ? 'stopped' : 'playing')}
              onNavigate={navigate}
            />
          )}
        </div>
      </div>
      <div
        className="campaigns__stage"
        id={STAGE_ID}
        aria-live={isPlaying ? 'off' : 'polite'}
        {...swipe}
      >
        {slides.map((slide, index) => (
          <CampaignSlidePanel
            key={slide.id}
            slide={slide}
            text={text}
            isActive={index === position.index}
            isMoving={
              position.leaving !== null && [position.index, position.leaving].includes(index)
            }
            shouldLoad={[0, 1, -1].some(
              (nearby) => (position.index + nearby + slides.length) % slides.length === index,
            )}
            panelRef={(element) => {
              if (element) panels.current.set(index, element)
              else panels.current.delete(index)
            }}
          />
        ))}
      </div>
    </section>
  )
}
