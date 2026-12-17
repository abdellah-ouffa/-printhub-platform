import type { PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { providerHold, type TransactionalDb } from './budget'
import { currentRoute } from './NotificationSettings'
import { eventForEnquiry, type AlertKind, type EventView } from './outbox'
import { workerPresence, type WorkerPresence } from './workerPresence'

export type NotificationStatus = {
  routing: { enabled: boolean; recipients: number }
  worker: WorkerPresence
  providerPauseUntil: string | null
  event: EventView
  retryable: boolean
}

const RETRYABLE = new Set(['failed', 'blocked', 'held', 'cancelled', 'retry'])

export const alertKindOf = (kind: unknown): AlertKind => (kind === 'contact' ? 'contact' : 'quote')

export function databaseOf(payload: Payload): TransactionalDb {
  return (payload.db as unknown as PostgresAdapter).drizzle as unknown as TransactionalDb
}

export async function notificationStatus(
  payload: Payload,
  quoteId: number,
  kind: AlertKind,
  now: Date = new Date(),
): Promise<NotificationStatus> {
  const db = databaseOf(payload)
  const [route, event, worker, pause] = await Promise.all([
    currentRoute(payload, kind),
    eventForEnquiry(db, quoteId),
    workerPresence(db, now),
    providerHold(db, now),
  ])
  const needsRouting = !event || event.routing !== 'routed'
  const retryable = needsRouting || event.deliveries.some((entry) => RETRYABLE.has(entry.state))
  return {
    routing: { enabled: route.enabled, recipients: route.recipients.length },
    worker,
    providerPauseUntil: pause ? pause.toISOString() : null,
    event,
    retryable,
  }
}
