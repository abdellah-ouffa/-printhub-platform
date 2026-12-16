import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import type { TransactionalDb } from '@/domains/notifications/budget'

export const DATABASE_URL = process.env.PROTECTION_TEST_DATABASE_URL
export const run = randomUUID().slice(0, 8)

export type Instance = { pool: pg.Pool; db: TransactionalDb }

export function instance(): Instance {
  const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 4 })
  return { pool, db: drizzle(pool) as unknown as TransactionalDb }
}

let counter = 0
const created: number[] = []

export async function createEnquiry(
  pool: pg.Pool | pg.PoolClient,
  kind: 'contact' | 'quote' = 'quote',
): Promise<number> {
  counter += 1
  const { rows } = await pool.query(
    `INSERT INTO quote_requests (reference, submission_key, name, contact, kind, status, revision)
     VALUES ($1, $2, 'Test', 'test@example.test', $3, 'new', 0) RETURNING id`,
    [`T-${run}-${counter}`, `notify-${run}-${counter}`, kind],
  )
  const id = Number(rows[0].id)
  created.push(id)
  return id
}

export async function deliveries(pool: pg.Pool, quoteId: number) {
  const { rows } = await pool.query(
    `SELECT d.recipient, d.status, d.attempts, d.last_error, d.message_id, d.next_attempt_at
     FROM notification_deliveries d JOIN notification_events e ON e.id = d.event_id
     WHERE e.event_key = $1 ORDER BY d.recipient`,
    [`enquiry-created:${quoteId}`],
  )
  return rows as {
    recipient: string
    status: string
    attempts: number
    last_error: string | null
    message_id: string | null
    next_attempt_at: Date
  }[]
}

export async function cleanUp(pool: pg.Pool) {
  await pool.query(`DELETE FROM notification_events WHERE event_key = ANY($1::text[])`, [
    created.map((id) => `enquiry-created:${id}`),
  ])
  await pool.query(`DELETE FROM quote_requests WHERE reference LIKE $1`, [`T-${run}-%`])
}
