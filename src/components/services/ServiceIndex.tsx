'use client'

import Link from 'next/link'
import { useId, useRef, useState } from 'react'
import type { Locale } from '@/config/locales'
import type { ServiceEntry } from '@/domains/catalog/serviceEntries'
import { SERVICE_PROJECTS, type ServiceProject } from '@/domains/catalog/serviceProjects'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { serviceNumeral } from '../home/serviceNumeral'
import { PrintedImage } from './PrintedImage'
import { useAutoplay } from './useAutoplay'

type ServiceIndexProps = {
  locale: Locale
  services: ServiceEntry[]
  text: Messages['services']
  quote: { href: string; label: string }
  titleLevel: 'h2' | 'h3'
  isAboveFold?: boolean
}

const AUTOPLAY_MS = 4200
const STAGE_SIZES = '(max-width: 1000px) 100vw, 42vw'

export function ServiceIndex({
  locale,
  services,
  text,
  quote,
  titleLevel,
  isAboveFold = false,
}: ServiceIndexProps) {
  const baseId = useId()
  const stage = useRef<HTMLDivElement>(null)
  const [openId, setOpenId] = useState<number | null>(services[0]?.id ?? null)
  const [previewId, setPreviewId] = useState<number | null>(null)
  const [project, setProject] = useState<ServiceProject | null>(null)
  const [hasInteracted, setHasInteracted] = useState(false)
  const Title = titleLevel

  const matches = (service: ServiceEntry) => project === null || service.projects.includes(project)
  const matching = services.filter(matches)
  const autoId = useAutoplay(
    stage,
    matching.map(({ id }) => id),
    hasInteracted,
    AUTOPLAY_MS,
  )
  const shownId = previewId ?? autoId ?? openId ?? matching[0]?.id
  const shownIndex = Math.max(
    0,
    services.findIndex(({ id }) => id === shownId),
  )
  const shown = services[shownIndex]
  const usedProjects = SERVICE_PROJECTS.filter(({ value }) =>
    services.some((service) => service.projects.includes(value)),
  )

  const interact = () => setHasInteracted(true)
  const chooseProject = (value: ServiceProject | null) => {
    interact()
    setProject(value)
    const first = services.find((service) => value === null || service.projects.includes(value))
    if (value !== null && first) setOpenId(first.id)
  }

  if (!shown) return null
  return (
    <div className="svx">
      {usedProjects.length > 0 && (
        <div className="svx__filters" role="group" aria-label={text.filterLabel}>
          <span className="svx__ask" aria-hidden="true">
            {text.filterLabel}
          </span>
          <button
            type="button"
            className="svx__filter"
            aria-pressed={project === null}
            onClick={() => chooseProject(null)}
          >
            {text.all}
          </button>
          {usedProjects.map(({ value }) => (
            <button
              key={value}
              type="button"
              className="svx__filter"
              aria-pressed={project === value}
              onClick={() => chooseProject(project === value ? null : value)}
            >
              {text.projects[value]}
            </button>
          ))}
          <p className="visually-hidden" aria-live="polite">
            {project && fill(text.matching, { count: matching.length, total: services.length })}
          </p>
        </div>
      )}
      <div className="svx__body">
        <div className="svx__stage" ref={stage} aria-hidden="true">
          <Link className="svx__frame" href={shown.href} tabIndex={-1}>
            {shown.image && (
              <PrintedImage image={shown.image} sizes={STAGE_SIZES} priority={isAboveFold} />
            )}
          </Link>
          <p className="svx__caption">
            <span className="svx__caption-num">{serviceNumeral(shownIndex, locale)}</span>
            <span className="svx__caption-title">{shown.title}</span>
            <span className="svx__caption-pos">
              {fill(text.position, { current: shownIndex + 1, total: services.length })}
            </span>
          </p>
        </div>
        <ol
          className="svx__list"
          onPointerLeave={() => setPreviewId(null)}
          onPointerEnter={(event) => event.pointerType === 'mouse' && interact()}
        >
          {services.map((service, index) => {
            const isOpen = service.id === openId
            const toggleId = `${baseId}-toggle-${service.id}`
            const panelId = `${baseId}-panel-${service.id}`
            return (
              <li
                key={service.id}
                className="svx__item"
                data-open={isOpen || undefined}
                data-shown={service.id === shownId || undefined}
                data-auto={service.id === autoId || undefined}
                data-muted={!matches(service) || undefined}
              >
                <Title className="svx__head">
                  <button
                    id={toggleId}
                    type="button"
                    className="svx__toggle"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => {
                      interact()
                      setOpenId(isOpen ? null : service.id)
                    }}
                    onPointerEnter={(event) =>
                      event.pointerType === 'mouse' && setPreviewId(service.id)
                    }
                    onFocus={() => {
                      interact()
                      setPreviewId(service.id)
                    }}
                    onBlur={() => setPreviewId(null)}
                  >
                    <span className="svx__num">{serviceNumeral(index, locale)}</span>
                    <span className="svx__title">{service.title}</span>
                    <span className="svx__sign" aria-hidden="true" />
                  </button>
                </Title>
                <div
                  id={panelId}
                  className="svx__panel"
                  role="region"
                  aria-labelledby={toggleId}
                  inert={!isOpen}
                >
                  <div className="svx__inner">
                    {isOpen && service.image && (
                      <div className="svx__photo">
                        <PrintedImage
                          image={service.image}
                          sizes={STAGE_SIZES}
                          printFirst={hasInteracted}
                          priority={isAboveFold && !hasInteracted}
                        />
                      </div>
                    )}
                    <p className="svx__summary">{service.summary}</p>
                    {service.chips.length > 0 && (
                      <ul className="svx__chips" aria-label={text.highlights}>
                        {service.chips.map(({ label, href }) => (
                          <li key={label}>
                            {href ? (
                              <Link className="svx__chip" href={href}>
                                {label}
                              </Link>
                            ) : (
                              <span className="svx__chip">{label}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link className="textlink svx__more" href={service.href}>
                      {text.open} <Icon name="arrow" />
                    </Link>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
      <div className="svx__cta">
        <span className="svx__cmyk" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <div>
          <p className="svx__cta-title">{text.ctaTitle}</p>
          <p className="svx__cta-text">{text.ctaText}</p>
        </div>
        <Link className="btn btn--ink btn--lg" href={quote.href}>
          {quote.label} <Icon name="arrow" />
        </Link>
      </div>
    </div>
  )
}
