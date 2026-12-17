import type { NotificationStatus } from '@/domains/notifications/notificationStatus'
import type { DeliveryView } from '@/domains/notifications/outbox'
import { fill, type AdminLanguage } from './copy'
import { formatDateTime } from './format'
import type { DisplayState, NotificationCopy } from './notificationCopy'

export type SystemLine = { key: string; label: string; value: string; tone: 'ok' | 'warn' }

export function displayStateOf(delivery: DeliveryView): DisplayState {
  if (delivery.state === 'failed' && delivery.problem === 'unconfirmed') return 'unconfirmed'
  if (delivery.state === 'held' && delivery.problem === 'notifications-disabled') return 'paused'
  return delivery.state
}

export function problemOf(delivery: DeliveryView, copy: NotificationCopy): string | null {
  if (!delivery.problem || delivery.state === 'accepted') return null
  if (displayStateOf(delivery) === 'paused') return null
  return copy.problems[delivery.problem] ?? copy.problems.unknown ?? null
}

export function systemLines(
  status: NotificationStatus,
  copy: NotificationCopy,
  language: AdminLanguage,
): SystemLine[] {
  const { system } = copy
  const when = (value: string) => formatDateTime(value, language)
  const routing: SystemLine = !status.routing.enabled
    ? { key: 'routing', label: system.routing, value: system.routingPaused, tone: 'warn' }
    : status.routing.recipients === 0
      ? { key: 'routing', label: system.routing, value: system.routingEmpty, tone: 'warn' }
      : {
          key: 'routing',
          label: system.routing,
          value: fill(system.routingOn, { count: String(status.routing.recipients) }),
          tone: 'ok',
        }
  const { worker } = status
  const service: SystemLine =
    worker.state === 'active'
      ? {
          key: 'worker',
          label: system.worker,
          value: fill(system.workerActive[worker.mode], { date: when(worker.seenAt) }),
          tone: 'ok',
        }
      : worker.state === 'stale'
        ? {
            key: 'worker',
            label: system.worker,
            value: fill(system.workerStale, { date: when(worker.seenAt) }),
            tone: 'warn',
          }
        : { key: 'worker', label: system.worker, value: system.workerNone, tone: 'warn' }
  const lines = [routing, service]
  if (status.providerPauseUntil) {
    lines.push({
      key: 'provider',
      label: system.provider,
      value: fill(system.providerPause, { date: when(status.providerPauseUntil) }),
      tone: 'warn',
    })
  }
  return lines
}

export function eventNote(status: NotificationStatus, copy: NotificationCopy): string | null {
  if (!status.event) return copy.noEvent
  if (status.event.routing === 'disabled') return copy.routingDisabled
  if (status.event.routing === 'unrouted') return copy.routingUnrouted
  return null
}

export function waitsForWorker(status: NotificationStatus): boolean {
  return (
    status.worker.state !== 'active' &&
    (status.event?.deliveries ?? []).some((delivery) =>
      ['queued', 'retry', 'held'].includes(delivery.state),
    )
  )
}

export function canRetry(status: NotificationStatus): boolean {
  return status.retryable && status.routing.enabled && status.routing.recipients > 0
}

export function needsInboxCheck(status: NotificationStatus): boolean {
  return (status.event?.deliveries ?? []).some(
    (delivery) => displayStateOf(delivery) === 'unconfirmed',
  )
}
