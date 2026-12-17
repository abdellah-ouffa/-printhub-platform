import { useId, useState } from 'react'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import type { QuoteService } from './useQuoteSelection'

const ALWAYS_SHOWN = 3

type ProjectChoiceProps = {
  text: Messages['quote']
  services: QuoteService[]
  selected: number | null
  unsure: boolean
  onSelect: (id: number | null) => void
}

export function foldedServices(services: QuoteService[], selected: number | null): number[] {
  return services
    .filter((service, index) => index >= ALWAYS_SHOWN && service.id !== selected)
    .map((service) => service.id)
}

export function ProjectChoice({ text, services, selected, unsure, onSelect }: ProjectChoiceProps) {
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  if (services.length === 0) return null
  const folded = foldedServices(services, selected)
  const collapsed = !expanded && folded.length > 0
  return (
    <fieldset
      className="field field--full picker picker--project"
      data-collapsed={collapsed ? '' : undefined}
    >
      <legend>{text.projectType}</legend>
      <div className="picker__grid" id={`${id}-grid`}>
        {services.map((service) => (
          <label
            className={folded.includes(service.id) ? 'pick pick--extra' : 'pick'}
            key={service.id}
          >
            <input
              className="pick__input"
              type="radio"
              name="service"
              value={service.id}
              checked={selected === service.id}
              onChange={() => onSelect(service.id)}
              aria-labelledby={`${id}-${service.id}-title`}
              aria-describedby={service.summary ? `${id}-${service.id}-summary` : undefined}
            />
            <span className="pick__media" aria-hidden="true">
              {service.thumbnail && <img src={service.thumbnail} alt="" loading="lazy" />}
            </span>
            <span className="pick__text">
              <span className="pick__title" id={`${id}-${service.id}-title`}>
                {service.title}
              </span>
              {service.summary && (
                <span className="pick__summary" id={`${id}-${service.id}-summary`}>
                  {service.summary}
                </span>
              )}
            </span>
            <span className="pick__mark" aria-hidden="true">
              <Icon name="check" />
            </span>
          </label>
        ))}
        <label className="pick pick--plain">
          <input
            className="pick__input"
            type="radio"
            name="service"
            value=""
            checked={selected === null && unsure}
            onChange={() => onSelect(null)}
            aria-labelledby={`${id}-unsure-title`}
            aria-describedby={`${id}-unsure-summary`}
          />
          <span className="pick__text">
            <span className="pick__title" id={`${id}-unsure-title`}>
              {text.unsure}
            </span>
            <span className="pick__summary" id={`${id}-unsure-summary`}>
              {text.unsureHint}
            </span>
          </span>
          <span className="pick__mark" aria-hidden="true">
            <Icon name="check" />
          </span>
        </label>
      </div>
      {folded.length > 0 && (
        <button
          className="picker__more"
          type="button"
          aria-expanded={expanded}
          aria-controls={`${id}-grid`}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? text.showFewer : fill(text.showMore, { count: folded.length })}
          <Icon name="next" />
        </button>
      )}
    </fieldset>
  )
}
