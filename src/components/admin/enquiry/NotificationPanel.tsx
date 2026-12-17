'use client'

import { useId, useState } from 'react'
import type { NotificationStatus } from '@/domains/notifications/notificationStatus'
import type { DeliveryView } from '@/domains/notifications/outbox'
import {
  canRetry,
  displayStateOf,
  eventNote,
  needsInboxCheck,
  problemOf,
  systemLines,
  waitsForWorker,
} from './alertDisplay'
import { fill, type AdminLanguage } from './copy'
import { formatDateTime } from './format'
import type { NotificationCopy } from './notificationCopy'

type Props = {
  id: number
  apiRoute: string
  language: AdminLanguage
  initial: NotificationStatus
  copy: NotificationCopy
}

type Phase =
  { name: 'idle' } | { name: 'busy' } | { name: 'done'; message: string; failed: boolean }

function DeliveryLine({
  delivery,
  number,
  copy,
  language,
}: {
  delivery: DeliveryView
  number: number
  copy: NotificationCopy
  language: AdminLanguage
}) {
  const display = displayStateOf(delivery)
  const problem = problemOf(delivery, copy)
  const details = [
    delivery.acceptedAt
      ? fill(copy.acceptedAt, { date: formatDateTime(delivery.acceptedAt, language) })
      : null,
    delivery.nextAttemptAt
      ? fill(copy.nextAttempt, { date: formatDateTime(delivery.nextAttemptAt, language) })
      : null,
    delivery.attempts > 0 ? fill(copy.attempts, { count: String(delivery.attempts) }) : null,
  ].filter(Boolean)
  return (
    <li
      className={`printhub-alert printhub-alert--${display}`}
      data-state={delivery.state}
      data-display={display}
    >
      <span className="printhub-alert__who">
        {fill(copy.recipient, { number: String(number) })}
      </span>
      <strong className="printhub-alert__state">{copy.states[display]}</strong>
      {problem ? <span className="printhub-alert__problem">{problem}</span> : null}
      {details.length ? (
        <span className="printhub-enquiry__muted">{details.join(' · ')}</span>
      ) : null}
    </li>
  )
}

function RetryActions({
  copy,
  busy,
  inboxCheck,
  resend,
  onRetry,
}: {
  copy: NotificationCopy
  busy: boolean
  inboxCheck: boolean
  resend: boolean
  onRetry: () => void
}) {
  const [checked, setChecked] = useState(false)
  const checkId = useId()
  return (
    <div className="printhub-alerts__actions">
      {inboxCheck ? (
        <label className="printhub-alerts__check" htmlFor={checkId}>
          <input
            id={checkId}
            type="checkbox"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />
          <span>{copy.unconfirmedCheck}</span>
        </label>
      ) : null}
      <button
        type="button"
        className="printhub-enquiry__button printhub-enquiry__button--quiet"
        onClick={() => {
          setChecked(false)
          onRetry()
        }}
        disabled={busy || (inboxCheck && !checked)}
      >
        {busy ? copy.retrying : resend ? copy.retry : copy.send}
      </button>
    </div>
  )
}

export function NotificationPanel({ id, apiRoute, language, initial, copy }: Props) {
  const [status, setStatus] = useState(initial)
  const [phase, setPhase] = useState<Phase>({ name: 'idle' })
  const deliveries = status.event?.deliveries ?? []
  const note = eventNote(status, copy)

  async function retry() {
    setPhase({ name: 'busy' })
    try {
      const response = await fetch(`${apiRoute}/quote-requests/${id}/notifications/retry`, {
        method: 'POST',
        credentials: 'include',
      })
      const body = (await response.json().catch(() => ({}))) as {
        error?: string
        status?: NotificationStatus
      }
      if (response.ok && body.status) {
        setStatus(body.status)
        setPhase({ name: 'done', message: copy.retried, failed: false })
      } else {
        const message: string = copy.retryErrors[body.error ?? ''] ?? copy.retryErrors.default
        setPhase({ name: 'done', message, failed: true })
      }
    } catch {
      setPhase({ name: 'done', message: copy.retryErrors.default, failed: true })
    }
  }

  return (
    <section className="printhub-enquiry__card printhub-alerts" aria-labelledby="enquiry-alerts">
      <h2 id="enquiry-alerts">{copy.title}</h2>
      <dl className="printhub-alerts__system">
        {systemLines(status, copy, language).map((line) => (
          <div
            key={line.key}
            className={`printhub-alerts__line printhub-alerts__line--${line.tone}`}
          >
            <dt>{line.label}</dt>
            <dd data-system={line.key}>{line.value}</dd>
          </div>
        ))}
      </dl>
      {note ? <p className="printhub-enquiry__hint">{note}</p> : null}
      {deliveries.length ? (
        <ol className="printhub-alerts__list">
          {deliveries.map((delivery, index) => (
            <DeliveryLine
              key={index}
              delivery={delivery}
              number={index + 1}
              copy={copy}
              language={language}
            />
          ))}
        </ol>
      ) : null}
      {deliveries.some((delivery) => delivery.state === 'accepted') ? (
        <p className="printhub-enquiry__hint">{copy.acceptedNote}</p>
      ) : null}
      {waitsForWorker(status) ? (
        <p className="printhub-enquiry__hint">{copy.waitingForWorker}</p>
      ) : null}
      {canRetry(status) ? (
        <RetryActions
          copy={copy}
          busy={phase.name === 'busy'}
          inboxCheck={needsInboxCheck(status)}
          resend={deliveries.length > 0}
          onRetry={retry}
        />
      ) : null}
      <p
        role="status"
        className={
          phase.name === 'done' && phase.failed
            ? 'printhub-enquiry__error'
            : 'printhub-enquiry__hint'
        }
      >
        {phase.name === 'done' ? phase.message : ''}
      </p>
    </section>
  )
}
