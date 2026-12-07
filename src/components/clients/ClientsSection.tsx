'use client'

import type { CSSProperties } from 'react'
import { canMove, splitIntoRows } from '@/domains/clients/logoRows'
import { balancedColumns } from '@/domains/clients/logoSize'
import type { ClientLogo } from '@/domains/clients/queries'
import type { Heading } from '@/domains/content/homepageQuery'
import type { Messages } from '@/messages'
import { useReducedMotion } from '../hooks/useMediaQuery'
import { Icon } from '../Icon'
import { ClientLogoItems } from './ClientLogoItems'
import { ClientRail } from './ClientRail'
import { usePausePreference } from './usePausePreference'

type ListStyle = CSSProperties & { '--cols': number }
type ClientsSectionProps = { logos: ClientLogo[]; heading: Heading; text: Messages['clients'] }

const ROW_SPEEDS = [26, 20, 23]
const rowSpeed = (row: number) => ROW_SPEEDS[row % ROW_SPEEDS.length] ?? 24

export function ClientsSection({ logos, heading, text }: ClientsSectionProps) {
  const [isPaused, togglePause] = usePausePreference()
  const isReduced = useReducedMotion()
  const rows = splitIntoRows(logos)
  const isRail = canMove(rows) && !isReduced
  const listStyle: ListStyle = { '--cols': balancedColumns(logos.length) }

  return (
    <section
      className={`clients${isRail ? ' clients--rail' : ''}`}
      id="clients"
      aria-labelledby="clients-title"
      data-state={isRail ? (isPaused ? 'paused' : 'playing') : 'static'}
      data-pause={isPaused ? 'user' : ''}
    >
      <div className="wrap">
        <div className="sec-head clients__head">
          <p className="caps">{heading.kicker}</p>
          <h2 id="clients-title">
            {heading.title} <em>{heading.accent}</em>
          </h2>
          <p className="clients__intro">{heading.intro}</p>
          <div className="aside clients__aside">
            {isRail && (
              <button
                type="button"
                className={`clients__toggle${isPaused ? ' is-paused' : ''}`}
                aria-label={isPaused ? text.playLabel : text.pauseLabel}
                onClick={togglePause}
              >
                <Icon name="pause" className="icon-pause" />
                <Icon name="play" className="icon-play" />
                <span>{isPaused ? text.play : text.pause}</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {isRail ? (
        <div className="clients__rows">
          {rows.map((row, index) => (
            <ClientRail
              key={index}
              logos={row}
              label={text.list}
              websiteLabel={text.website}
              isPaused={isPaused}
              isReversed={index % 2 === 1}
              speed={rowSpeed(index)}
            />
          ))}
        </div>
      ) : (
        <div className="clients__viewport">
          <ul className="clients__list" role="list" aria-label={text.list} style={listStyle}>
            <ClientLogoItems logos={logos} websiteLabel={text.website} />
          </ul>
        </div>
      )}
      {logos.some((logo) => logo.isDemo) && (
        <div className="wrap">
          <p className="clients__preview">{text.demo}</p>
        </div>
      )}
    </section>
  )
}
