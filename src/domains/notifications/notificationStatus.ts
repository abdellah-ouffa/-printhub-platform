import type { PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import type { TransactionalDb } from './budget'
import { mailSettings } from './mailSettings'
import { currentRoute } from './NotificationSettings'
import { eventForEnquiry, type AlertKind, type EventView } from './outbox'

export type NotificationStatus = {
  delivery: 'active' | 'disabled' | 'incomplete'
  alertsEnabled: boolean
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
): Promise<NotificationStatus> {
  const settings = mailSettings()
  const [route, event] = await Promise.all([
    currentRoute(payload, kind),
    eventForEnquiry(databaseOf(payload), quoteId),
  ])
  const delivery =
    settings.mode === 'disabled'
      ? 'disabled'
      : settings.mode === 'invalid'
        ? 'incomplete'
        : 'active'
  const needsRouting = !event || event.routing !== 'routed'
  const retryable = needsRouting || event.deliveries.some((entry) => RETRYABLE.has(entry.state))
  return { delivery, alertsEnabled: route.enabled, event, retryable }
}
