'use client'

import { useState } from 'react'
import type { NotificationStatus } from '@/domains/notifications/notificationStatus'
import type { DeliveryView } from '@/domains/notifications/outbox'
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

function notesOf(status: NotificationStatus, copy: NotificationCopy): string[] {
  const notes: string[] = []
  if (status.delivery === 'disabled') notes.push(copy.deliveryDisabled)
  if (status.delivery === 'incomplete') notes.push(copy.deliveryIncomplete)
  if (!status.alertsEnabled) notes.push(copy.alertsOff)
  if (!status.event) notes.push(copy.noEvent)
  else if (status.event.routing === 'disabled') notes.push(copy.routingDisabled)
  else if (status.event.routing === 'unrouted') notes.push(copy.routingUnrouted)
  return notes
}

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
  const problem = delivery.problem
    ? (copy.problems[delivery.problem] ?? copy.problems.unknown)
    : null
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
    <li className={`printhub-alert printhub-alert--${delivery.state}`} data-state={delivery.state}>
      <span className="printhub-alert__who">
        {fill(copy.recipient, { number: String(number) })}
      </span>
      <strong className="printhub-alert__state">
        {copy.states[delivery.state]}
        {problem ? ` · ${problem}` : null}
      </strong>
      {details.length ? (
        <span className="printhub-enquiry__muted">{details.join(' · ')}</span>
      ) : null}
    </li>
  )
}

export function NotificationPanel({ id, apiRoute, language, initial, copy }: Props) {
  const [status, setStatus] = useState(initial)
  const [phase, setPhase] = useState<Phase>({ name: 'idle' })
  const deliveries = status.event?.deliveries ?? []
  const notes = notesOf(status, copy)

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
      {notes.map((note) => (
        <p key={note} className="printhub-enquiry__hint">
          {note}
        </p>
      ))}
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
      {status.retryable && status.alertsEnabled ? (
        <button
          type="button"
          className="printhub-enquiry__button printhub-enquiry__button--quiet"
          onClick={retry}
          disabled={phase.name === 'busy'}
        >
          {phase.name === 'busy' ? copy.retrying : deliveries.length ? copy.retry : copy.send}
        </button>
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
