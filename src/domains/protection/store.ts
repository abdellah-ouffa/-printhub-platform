import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { createGate } from './gate'

type SQL = ReturnType<typeof sql>
export type LimitRule = { limit: number; windowSeconds: number }
export type LimitResult = { allowed: boolean; estimate: number }

export class ProtectionUnavailableError extends Error {
  constructor(cause: unknown) {
    super('protection-store-unavailable', { cause })
    this.name = 'ProtectionUnavailableError'
  }
}

const STATEMENT_TIMEOUT = sql.raw(`SET LOCAL statement_timeout = 2000`)
const PRUNE_BATCH = 500
const PRUNE_ONE_IN = 50
const guarded = createGate({ concurrent: 4, queued: 64, waitMs: 2500 })

type Row = Record<string, unknown>

async function query(payload: Payload, statement: SQL): Promise<Row[]> {
  const { drizzle } = payload.db as unknown as PostgresAdapter
  try {
    return await guarded(() =>
      drizzle.transaction(async (transaction) => {
        await transaction.execute(STATEMENT_TIMEOUT)
        const result = await transaction.execute(statement)
        return result.rows as Row[]
      }),
    )
  } catch (error) {
    throw new ProtectionUnavailableError(error)
  }
}

const span = (seconds: number) => sql`${`${seconds} seconds`}::interval`

function nextWindowStart(seconds: number): SQL {
  return sql`CASE
    WHEN now() >= l.window_start + 2 * ${span(seconds)} THEN now()
    WHEN now() >= l.window_start + ${span(seconds)} THEN l.window_start + ${span(seconds)}
    ELSE l.window_start END`
}

export async function consumeLimit(
  payload: Payload,
  bucket: string,
  { limit, windowSeconds }: LimitRule,
): Promise<LimitResult> {
  const window = span(windowSeconds)
  const rows = await query(
    payload,
    sql`INSERT INTO security_rate_limits AS l
        (bucket, window_start, current_hits, previous_hits, expires_at)
      VALUES (${bucket}, now(), 1, 0, now() + 2 * ${window})
      ON CONFLICT (bucket) DO UPDATE SET
        previous_hits = CASE
          WHEN now() >= l.window_start + 2 * ${window} THEN 0
          WHEN now() >= l.window_start + ${window} THEN l.current_hits
          ELSE l.previous_hits END,
        current_hits = CASE
          WHEN now() >= l.window_start + ${window} THEN 1
          ELSE l.current_hits + 1 END,
        window_start = ${nextWindowStart(windowSeconds)},
        expires_at = ${nextWindowStart(windowSeconds)} + 2 * ${window}
      RETURNING current_hits, previous_hits,
        EXTRACT(EPOCH FROM now() - window_start)::float8 AS elapsed`,
  )
  if (Math.random() * PRUNE_ONE_IN < 1) void pruneExpired(payload).catch(() => undefined)
  const { current_hits, previous_hits, elapsed } = rows[0] as Record<string, number>
  const carried = Number(previous_hits) * Math.max(0, 1 - Number(elapsed) / windowSeconds)
  const estimate = carried + Number(current_hits)
  return { allowed: estimate <= limit, estimate }
}

export async function clearLimit(payload: Payload, bucket: string): Promise<void> {
  await query(payload, sql`DELETE FROM security_rate_limits WHERE bucket = ${bucket}`)
}

export async function claimFormToken(
  payload: Payload,
  tokenId: string,
  requestKey: string | null,
  expiresAt: Date,
): Promise<boolean> {
  const rows = await query(
    payload,
    sql`INSERT INTO security_form_tokens AS t (token_id, request_key, expires_at)
      VALUES (${tokenId}, ${requestKey}, ${expiresAt.toISOString()}::timestamptz)
      ON CONFLICT (token_id) DO UPDATE SET expires_at = t.expires_at
        WHERE t.request_key IS NOT NULL AND t.request_key = EXCLUDED.request_key
      RETURNING token_id`,
  )
  return rows.length === 1
}

export async function pruneExpired(payload: Payload): Promise<number> {
  const limits = await query(
    payload,
    sql`DELETE FROM security_rate_limits WHERE bucket IN (
      SELECT bucket FROM security_rate_limits WHERE expires_at < now() LIMIT ${PRUNE_BATCH})
      RETURNING 1`,
  )
  const tokens = await query(
    payload,
    sql`DELETE FROM security_form_tokens WHERE token_id IN (
      SELECT token_id FROM security_form_tokens WHERE expires_at < now() LIMIT ${PRUNE_BATCH})
      RETURNING 1`,
  )
  return limits.length + tokens.length
}
