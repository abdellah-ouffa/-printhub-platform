import { sql } from '@payloadcms/db-postgres'
import type { MailLimit } from './mailSettings'
import type { Db } from './outbox'

export type TransactionalDb = Db & { transaction: <T>(work: (tx: Db) => Promise<T>) => Promise<T> }
export type Reservation = { ok: true } | { ok: false; until: Date }

const BUDGET_LOCK = 7_201_516
const PRUNE_BATCH = 500

const at = (value: Date) => sql`${value.toISOString()}::timestamptz`
const since = (now: Date, seconds: number) => new Date(now.getTime() - seconds * 1000)

async function earliestRoom(
  tx: Db,
  now: Date,
  { windowSeconds, limit }: MailLimit,
  count: number,
): Promise<Date | null> {
  if (count > limit) return new Date(now.getTime() + windowSeconds * 1000)
  const { rows } = await tx.execute(
    sql`SELECT count(*)::int AS used FROM mail_budget_reservations
      WHERE reserved_at > ${at(since(now, windowSeconds))} AND reserved_at <= ${at(now)}`,
  )
  const used = Number((rows[0] as { used: number }).used)
  const excess = used + count - limit
  if (excess <= 0) return null
  const oldest = await tx.execute(
    sql`SELECT reserved_at FROM mail_budget_reservations
      WHERE reserved_at > ${at(since(now, windowSeconds))} AND reserved_at <= ${at(now)}
      ORDER BY reserved_at, id OFFSET ${excess - 1} LIMIT 1`,
  )
  const freedAt = new Date(String((oldest.rows[0] as { reserved_at: string }).reserved_at))
  return new Date(freedAt.getTime() + windowSeconds * 1000)
}

export async function providerHold(tx: Db, now: Date): Promise<Date | null> {
  const { rows } = await tx.execute(
    sql`SELECT max(held_until) AS until FROM mail_provider_holds
      WHERE held_from <= ${at(now)} AND held_until > ${at(now)}`,
  )
  const until = (rows[0] as { until: string | Date | null } | undefined)?.until
  if (!until) return null
  return until instanceof Date ? until : new Date(until)
}

export async function holdProvider(
  db: TransactionalDb,
  options: { now: Date; until: Date; reason: string },
): Promise<void> {
  const { now, until, reason } = options
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${BUDGET_LOCK})`)
    await tx.execute(
      sql`INSERT INTO mail_provider_holds (held_from, held_until, reason)
        VALUES (${at(now)}, ${at(until)}, ${reason})`,
    )
    await tx.execute(
      sql`DELETE FROM mail_provider_holds WHERE id IN (
        SELECT id FROM mail_provider_holds WHERE held_until <= ${at(now)} LIMIT ${PRUNE_BATCH})`,
    )
  })
}

export async function reserveBudget(
  db: TransactionalDb,
  options: { now: Date; limits: MailLimit[]; count: number; purpose: string },
): Promise<Reservation> {
  const { now, limits, count, purpose } = options
  return db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL statement_timeout = 5000`)
    await tx.execute(sql`SELECT pg_advisory_xact_lock(${BUDGET_LOCK})`)
    let until: Date | null = await providerHold(tx, now)
    for (const limit of limits) {
      const room = await earliestRoom(tx, now, limit, count)
      if (room && (!until || room > until)) until = room
    }
    if (until) return { ok: false, until }
    await tx.execute(
      sql`INSERT INTO mail_budget_reservations (reserved_at, purpose)
        SELECT ${at(now)}, ${purpose} FROM generate_series(1, ${count})`,
    )
    const longest = Math.max(...limits.map((limit) => limit.windowSeconds))
    await tx.execute(
      sql`DELETE FROM mail_budget_reservations WHERE id IN (
        SELECT id FROM mail_budget_reservations WHERE reserved_at <= ${at(since(now, longest))}
        LIMIT ${PRUNE_BATCH})`,
    )
    return { ok: true }
  })
}
