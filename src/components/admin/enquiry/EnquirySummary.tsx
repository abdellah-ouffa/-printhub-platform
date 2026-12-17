import type { ReactNode } from 'react'
import type { Locale } from '@/config/locales'
import { formatCalendarDate } from '@/domains/enquiries/preferredDate'
import type { WorkspaceView } from '@/domains/enquiries/workspace'
import type { AdminLanguage, WorkspaceCopy } from './copy'
import { formatQuantity } from './format'

export type Labels = { copy: WorkspaceCopy; language: AdminLanguage; contentLocale: Locale }

export function Entry({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="printhub-enquiry__entry">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function Summary({ view, copy, language, contentLocale }: { view: WorkspaceView } & Labels) {
  const { details } = view
  const entries = [
    details.service ? (
      <Entry key="service" label={copy.service}>
        <bdi lang={contentLocale}>{details.service}</bdi>
      </Entry>
    ) : null,
    details.category ? (
      <Entry key="category" label={copy.category}>
        <bdi lang={contentLocale}>{details.category}</bdi>
      </Entry>
    ) : null,
    details.dimensions ? (
      <Entry key="dimensions" label={copy.dimensions}>
        <bdi>{details.dimensions}</bdi>
      </Entry>
    ) : null,
    details.quantity !== null ? (
      <Entry key="quantity" label={copy.quantity}>
        {formatQuantity(details.quantity, language)}
      </Entry>
    ) : null,
    details.preferredDate ? (
      <Entry key="preferred-date" label={copy.preferredDate}>
        <time dateTime={details.preferredDate}>
          {formatCalendarDate(details.preferredDate, language)}
        </time>
      </Entry>
    ) : details.deadline ? (
      <Entry key="deadline" label={copy.deadline}>
        {copy.deadlines[details.deadline]}
      </Entry>
    ) : null,
  ].filter(Boolean)
  return (
    <section className="printhub-enquiry__card" aria-labelledby="enquiry-summary">
      <h2 id="enquiry-summary">{copy.summary}</h2>
      {view.kind === 'unclassified' ? (
        <p className="printhub-enquiry__notice">{copy.unclassifiedNote}</p>
      ) : null}
      {entries.length > 0 ? (
        <dl className="printhub-enquiry__details">{entries}</dl>
      ) : (
        <p className="printhub-enquiry__muted">{copy.noDetails}</p>
      )}
      {details.image ? (
        <figure className="printhub-enquiry__visual">
          <img src={details.image.url} alt={details.image.alt} loading="lazy" />
          <figcaption>{copy.image}</figcaption>
        </figure>
      ) : null}
    </section>
  )
}
