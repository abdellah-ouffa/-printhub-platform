import { useId } from 'react'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'
import type { QuoteService } from './useQuoteSelection'

type ProjectChoiceProps = {
  text: Messages['quote']
  services: QuoteService[]
  selected: number | null
  unsure: boolean
  onSelect: (id: number | null) => void
}

export function ProjectChoice({ text, services, selected, unsure, onSelect }: ProjectChoiceProps) {
  const id = useId()
  if (services.length === 0) return null
  return (
    <fieldset className="field field--full picker picker--project">
      <legend>{text.projectType}</legend>
      <div className="picker__grid">
        {services.map((service) => (
          <label className="pick" key={service.id}>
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
    </fieldset>
  )
}
