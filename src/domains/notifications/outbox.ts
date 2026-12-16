import { sql } from '@payloadcms/db-postgres'

type Statement = ReturnType<typeof sql>
export type Db = { execute: (statement: Statement) => Promise<{ rows: unknown[] }> }

export const DELIVERY_STATES = [
  'queued',
  'processing',
  'sending',
  'accepted',
  'retry',
  'failed',
  'blocked',
  'held',
  'cancelled',
] as const
export type DeliveryState = (typeof DELIVERY_STATES)[number]
export type AlertKind = 'contact' | 'quote'
export type Route = { enabled: boolean; recipients: string[]; locale: 'fr' | 'ar' | 'en' }

export type ClaimedDelivery = {
  id: number
  eventId: number
  eventKey: string
  quoteId: number | null
  kind: AlertKind
  recipient: string
  attempts: number
  quotaWaits: number
}

export type Completion =
  | { status: 'accepted'; messageId: string | null }
  | { status: 'retry'; error: string; nextAttemptAt: Date }
  | { status: 'failed' | 'blocked' | 'held' | 'cancelled'; error: string; attempted?: boolean }
  | { status: 'queued'; error: string; nextAttemptAt: Date; quotaWait?: boolean }

const at = (value: Date) => sql`${value.toISOString()}::timestamptz`
const REQUEUEABLE = sql`('failed', 'blocked', 'held', 'cancelled', 'retry')`

export const eventKeyFor = (quoteId: number) => `enquiry-created:${quoteId}`

export async function recordEnquiryEvent(
  db: Db,
  input: { quoteId: number; kind: AlertKind; route: Route },
): Promise<number | null> {
  const { quoteId, kind, route } = input
  const routing = !route.enabled ? 'disabled' : route.recipients.length ? 'routed' : 'unrouted'
  const { rows } = await db.execute(
    sql`INSERT INTO notification_events (event_key, quote_request_id, kind, routing)
      VALUES (${eventKeyFor(quoteId)}, ${quoteId}, ${kind}, ${routing})
      ON CONFLICT (event_key) DO NOTHING RETURNING id`,
  )
  const eventId = (rows[0] as { id?: number } | undefined)?.id
  if (eventId === undefined) return null
  if (routing === 'routed') {
    await db.execute(
      sql`INSERT INTO notification_deliveries (event_id, recipient, status)
        SELECT ${eventId}, recipient, 'queued' FROM json_array_elements_text(${JSON.stringify(route.recipients)}::json) AS recipient
        ON CONFLICT (event_id, recipient) DO NOTHING`,
    )
  }
  return Number(eventId)
}

export async function claimDeliveries(
  db: Db,
  options: { owner: string; now: Date; leaseSeconds: number; limit: number },
): Promise<ClaimedDelivery[]> {
  const { owner, now, leaseSeconds, limit } = options
  const expires = new Date(now.getTime() + leaseSeconds * 1000)
  const { rows } = await db.execute(
    sql`WITH due AS (
        SELECT id FROM notification_deliveries
        WHERE status IN ('queued', 'retry') AND next_attempt_at <= ${at(now)}
        ORDER BY next_attempt_at, id
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      ), claimed AS (
        UPDATE notification_deliveries d
        SET status = 'processing', lease_owner = ${owner}::uuid,
          lease_expires_at = ${at(expires)}, updated_at = ${at(now)}
        FROM due WHERE d.id = due.id
        RETURNING d.id, d.event_id, d.recipient, d.attempts, d.quota_waits
      )
      SELECT c.id, c.event_id, c.recipient, c.attempts, c.quota_waits, e.event_key, e.quote_request_id, e.kind
      FROM claimed c JOIN notification_events e ON e.id = c.event_id
      ORDER BY c.id`,
  )
  return (rows as Record<string, unknown>[]).map((row) => ({
    id: Number(row.id),
    eventId: Number(row.event_id),
    eventKey: String(row.event_key),
    quoteId: row.quote_request_id === null ? null : Number(row.quote_request_id),
    kind: row.kind === 'contact' ? 'contact' : 'quote',
    recipient: String(row.recipient),
    attempts: Number(row.attempts),
    quotaWaits: Number(row.quota_waits),
  }))
}

export async function recoverExpiredLeases(
  db: Db,
  now: Date,
  maxAttempts: number,
): Promise<{ requeued: number; unconfirmed: number }> {
  const later = new Date(now.getTime() + 60_000)
  const requeued = await db.execute(
    sql`UPDATE notification_deliveries
      SET status = CASE WHEN attempts + 1 >= ${maxAttempts} THEN 'failed' ELSE 'retry' END,
        last_error = 'interrupted', attempts = attempts + 1, next_attempt_at = ${at(later)},
        lease_owner = NULL, lease_expires_at = NULL, updated_at = ${at(now)}
      WHERE status = 'processing' AND lease_expires_at < ${at(now)} RETURNING id`,
  )
  const unconfirmed = await db.execute(
    sql`UPDATE notification_deliveries
      SET status = 'failed', last_error = 'unconfirmed', attempts = attempts + 1,
        lease_owner = NULL, lease_expires_at = NULL, updated_at = ${at(now)}
      WHERE status = 'sending' AND lease_expires_at < ${at(now)} RETURNING id`,
  )
  return { requeued: requeued.rows.length, unconfirmed: unconfirmed.rows.length }
}

export async function markSending(db: Db, id: number, owner: string, now: Date): Promise<boolean> {
  const { rows } = await db.execute(
    sql`UPDATE notification_deliveries SET status = 'sending', updated_at = ${at(now)}
      WHERE id = ${id} AND status = 'processing' AND lease_owner = ${owner}::uuid
        AND lease_expires_at > ${at(now)}
      RETURNING id`,
  )
  return rows.length === 1
}

function completionSet(completion: Completion, now: Date): Statement {
  switch (completion.status) {
    case 'accepted':
      return sql`status = 'accepted', message_id = ${completion.messageId},
        accepted_at = ${at(now)}, last_error = NULL, attempts = attempts + 1`
    case 'retry':
      return sql`status = 'retry', last_error = ${completion.error},
        next_attempt_at = ${at(completion.nextAttemptAt)}, attempts = attempts + 1`
    case 'queued':
      return sql`status = 'queued', last_error = ${completion.error},
        next_attempt_at = ${at(completion.nextAttemptAt)},
        quota_waits = quota_waits + ${completion.quotaWait ? 1 : 0}`
    default:
      return sql`status = ${completion.status}, last_error = ${completion.error},
        attempts = attempts + ${completion.attempted ? 1 : 0}`
  }
}

export async function completeDelivery(
  db: Db,
  id: number,
  owner: string,
  completion: Completion,
  now: Date,
): Promise<boolean> {
  const { rows } = await db.execute(
    sql`UPDATE notification_deliveries
      SET ${completionSet(completion, now)}, lease_owner = NULL, lease_expires_at = NULL,
        updated_at = ${at(now)}
      WHERE id = ${id} AND lease_owner = ${owner}::uuid AND status IN ('processing', 'sending')
      RETURNING id`,
  )
  return rows.length === 1
}

export async function cancelForEnquiry(db: Db, quoteId: number): Promise<void> {
  await db.execute(
    sql`UPDATE notification_deliveries SET status = 'cancelled', last_error = 'enquiry-deleted',
        updated_at = now()
      WHERE status IN ('queued', 'retry', 'held')
        AND event_id IN (SELECT id FROM notification_events WHERE quote_request_id = ${quoteId})`,
  )
}

export async function requeueForEnquiry(
  db: Db,
  input: { quoteId: number; kind: AlertKind; recipients: string[]; userId: number; now: Date },
): Promise<number> {
  const { quoteId, kind, recipients, userId, now } = input
  const event = await db.execute(
    sql`INSERT INTO notification_events (event_key, quote_request_id, kind, routing)
      VALUES (${eventKeyFor(quoteId)}, ${quoteId}, ${kind}, 'routed')
      ON CONFLICT (event_key) DO UPDATE SET routing = 'routed'
      RETURNING id`,
  )
  const eventId = Number((event.rows[0] as { id: number }).id)
  const { rows } = await db.execute(
    sql`INSERT INTO notification_deliveries AS d (event_id, recipient, status, next_attempt_at)
      SELECT ${eventId}, recipient, 'queued', ${at(now)}
      FROM json_array_elements_text(${JSON.stringify(recipients)}::json) AS recipient
      ON CONFLICT (event_id, recipient) DO UPDATE SET status = 'queued', attempts = 0, quota_waits = 0,
        last_error = NULL, next_attempt_at = ${at(now)}, updated_at = ${at(now)}
      WHERE d.status IN ${REQUEUEABLE}
      RETURNING d.id`,
  )
  await db.execute(
    sql`INSERT INTO notification_audit (event_id, user_id, action, affected, created_at)
      VALUES (${eventId}, ${userId}, 'retry', ${rows.length}, ${at(now)})`,
  )
  return rows.length
}

export type DeliveryView = {
  state: DeliveryState
  attempts: number
  problem: string | null
  nextAttemptAt: string | null
  acceptedAt: string | null
  updatedAt: string
}
export type EventView = { routing: string; createdAt: string; deliveries: DeliveryView[] } | null

const iso = (value: unknown) => (value === null ? null : new Date(String(value)).toISOString())

export async function eventForEnquiry(db: Db, quoteId: number): Promise<EventView> {
  const event = await db.execute(
    sql`SELECT id, routing, created_at FROM notification_events
      WHERE event_key = ${eventKeyFor(quoteId)}`,
  )
  const row = event.rows[0] as Record<string, unknown> | undefined
  if (!row) return null
  const { rows } = await db.execute(
    sql`SELECT status, attempts, last_error, next_attempt_at, accepted_at, updated_at
      FROM notification_deliveries WHERE event_id = ${row.id} ORDER BY id`,
  )
  return {
    routing: String(row.routing),
    createdAt: String(iso(row.created_at)),
    deliveries: (rows as Record<string, unknown>[]).map((delivery) => ({
      state: delivery.status as DeliveryState,
      attempts: Number(delivery.attempts),
      problem: delivery.last_error === null ? null : String(delivery.last_error),
      nextAttemptAt: ['queued', 'retry'].includes(String(delivery.status))
        ? iso(delivery.next_attempt_at)
        : null,
      acceptedAt: iso(delivery.accepted_at),
      updatedAt: String(iso(delivery.updated_at)),
    })),
  }
}

export async function queueSummary(db: Db, now: Date): Promise<Record<string, number>> {
  const { rows } = await db.execute(
    sql`SELECT status, count(*)::int AS total,
        COALESCE(max(EXTRACT(EPOCH FROM ${at(now)} - next_attempt_at)) FILTER (
          WHERE status IN ('queued', 'retry') AND next_attempt_at <= ${at(now)}), 0)::int AS overdue
      FROM notification_deliveries GROUP BY status`,
  )
  const summary: Record<string, number> = { overdueSeconds: 0 }
  for (const row of rows as { status: string; total: number; overdue: number }[]) {
    summary[row.status] = row.total
    summary.overdueSeconds = Math.max(summary.overdueSeconds ?? 0, row.overdue)
  }
  return summary
}
