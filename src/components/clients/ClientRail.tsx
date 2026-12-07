'use client'

import { useRef } from 'react'
import type { ClientLogo } from '@/domains/clients/queries'
import { useHolds } from '../hooks/useHolds'
import { ClientLogoItems } from './ClientLogoItems'
import { useCopies } from './useCopies'
import { useLogoRail } from './useLogoRail'

type ClientRailProps = {
  logos: ClientLogo[]
  label: string
  websiteLabel: string
  isPaused: boolean
  isReversed: boolean
  speed: number
}

export function ClientRail({
  logos,
  label,
  websiteLabel,
  isPaused,
  isReversed,
  speed,
}: ClientRailProps) {
  const viewport = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const { holds, setHold } = useHolds(viewport)
  const copies = useCopies(viewport, list)
  const rail = useLogoRail({
    viewport,
    track,
    list,
    isEnabled: true,
    isPaused,
    isReversed,
    speed,
    holds,
    setHold,
  })

  return (
    <div
      ref={viewport}
      className={`clients__viewport${rail.isDragging ? ' is-dragging' : ''}`}
      data-pause={holds.join(' ')}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHold('hover', true)}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setHold('hover', false)}
      onPointerDown={rail.startDrag}
      onPointerMove={rail.continueDrag}
      onPointerUp={rail.endDrag}
      onPointerCancel={rail.endDrag}
      onClickCapture={(event) => rail.shouldIgnoreClick() && event.preventDefault()}
      onFocus={(event) => {
        if (!event.target.matches(':focus-visible')) return
        setHold('focus', true)
        const item = event.target.closest<HTMLElement>('.clients__item')
        if (item) rail.reveal(item)
      }}
      onBlur={(event) =>
        !event.currentTarget.contains(event.relatedTarget) && setHold('focus', false)
      }
    >
      <div ref={track} className="clients__track">
        <ul ref={list} className="clients__list" role="list" aria-label={label}>
          <ClientLogoItems logos={logos} websiteLabel={websiteLabel} />
        </ul>
        {Array.from({ length: copies }, (_, copy) => (
          <ul key={copy} className="clients__list clients__list--clone" aria-hidden="true" inert>
            <ClientLogoItems logos={logos} websiteLabel={websiteLabel} isClone />
          </ul>
        ))}
      </div>
    </div>
  )
}
