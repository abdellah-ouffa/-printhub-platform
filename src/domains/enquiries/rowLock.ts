import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { PayloadRequest, TypeWithID } from 'payload'

export type LockedEnquiry = { kind?: unknown; status?: unknown; revision?: unknown }

export async function transactionDb(req: PayloadRequest, purpose: string) {
  const adapter = req.payload.db as unknown as PostgresAdapter
  const transactionID = await req.transactionID
  const session = transactionID === undefined ? undefined : adapter.sessions[transactionID]
  if (!session) throw new Error(`${purpose}-outside-transaction`)
  return session.db
}

export async function requestDb(req: PayloadRequest) {
  const adapter = req.payload.db as unknown as PostgresAdapter
  const transactionID = await req.transactionID
  const session = transactionID === undefined ? undefined : adapter.sessions[transactionID]
  return session ? session.db : adapter.drizzle
}

export async function lockEnquiry(
  req: PayloadRequest,
  id: TypeWithID['id'],
): Promise<LockedEnquiry | undefined> {
  const db = await transactionDb(req, 'quote-request-update')
  const { rows } = await db.execute(
    sql`SELECT kind, status, revision FROM quote_requests WHERE id = ${id} FOR UPDATE`,
  )
  return rows[0]
}
