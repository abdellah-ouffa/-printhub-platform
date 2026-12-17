import { sql } from '@payloadcms/db-postgres'
import type { Db } from './outbox'

export const HEARTBEAT_EVERY_MS = 30_000
export const STALE_AFTER_SECONDS = 120
const FORGET_AFTER_DAYS = 7

export type WorkerMode = 'smtp' | 'catcher'
export type WorkerPresence =
  | { state: 'active'; mode: WorkerMode; seenAt: string }
  | { state: 'stale'; mode: WorkerMode; seenAt: string }
  | { state: 'none' }

const at = (value: Date) => sql`${value.toISOString()}::timestamptz`

export async function recordHeartbeat(
  db: Db,
  input: { worker: string; mode: WorkerMode; startedAt: Date; now: Date },
): Promise<void> {
  const { worker, mode, startedAt, now } = input
  await db.execute(
    sql`INSERT INTO notification_worker_heartbeats (worker_id, mode, started_at, seen_at)
      VALUES (${worker}::uuid, ${mode}, ${at(startedAt)}, ${at(now)})
      ON CONFLICT (worker_id) DO UPDATE SET seen_at = EXCLUDED.seen_at, mode = EXCLUDED.mode`,
  )
  await db.execute(
    sql`DELETE FROM notification_worker_heartbeats
      WHERE seen_at < ${at(new Date(now.getTime() - FORGET_AFTER_DAYS * 86_400_000))}`,
  )
}

export async function clearHeartbeat(db: Db, worker: string): Promise<void> {
  await db.execute(
    sql`DELETE FROM notification_worker_heartbeats WHERE worker_id = ${worker}::uuid`,
  )
}

export function presenceOf(
  latest: { mode: string; seenAt: Date } | null,
  now: Date,
): WorkerPresence {
  if (!latest || (latest.mode !== 'smtp' && latest.mode !== 'catcher')) return { state: 'none' }
  const age = (now.getTime() - latest.seenAt.getTime()) / 1000
  const state = age <= STALE_AFTER_SECONDS ? 'active' : 'stale'
  return { state, mode: latest.mode, seenAt: latest.seenAt.toISOString() }
}

export async function workerPresence(db: Db, now: Date): Promise<WorkerPresence> {
  const { rows } = await db.execute(
    sql`SELECT mode, seen_at FROM notification_worker_heartbeats
      ORDER BY seen_at DESC LIMIT 1`,
  )
  const row = rows[0] as { mode: string; seen_at: unknown } | undefined
  return presenceOf(row ? { mode: row.mode, seenAt: new Date(String(row.seen_at)) } : null, now)
}
