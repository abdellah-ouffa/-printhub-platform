import { randomUUID } from 'node:crypto'
import { afterAll, describe, expect, it } from 'vitest'
import {
  clearHeartbeat,
  recordHeartbeat,
  STALE_AFTER_SECONDS,
  workerPresence,
} from '@/domains/notifications/workerPresence'
import { DATABASE_URL, instance } from './notificationDb'

describe.skipIf(!DATABASE_URL)('delivery worker heartbeats', () => {
  const store = instance()
  const base = 3000 + Math.floor(Math.random() * 500)
  const startedAt = new Date(Date.UTC(base, 0, 1))
  const later = (seconds: number) => new Date(startedAt.getTime() + seconds * 1000)
  const workers: string[] = []

  afterAll(async () => {
    await store.pool.query(
      `DELETE FROM notification_worker_heartbeats WHERE worker_id = ANY($1::uuid[])`,
      [workers],
    )
    await store.pool.end()
  })

  it('records a live worker, turns stale when heartbeats stop and forgets a stopped worker', async () => {
    const worker = randomUUID()
    workers.push(worker)
    await recordHeartbeat(store.db, { worker, mode: 'smtp', startedAt, now: later(30) })
    await recordHeartbeat(store.db, { worker, mode: 'smtp', startedAt, now: later(60) })
    expect(await workerPresence(store.db, later(90))).toEqual({
      state: 'active',
      mode: 'smtp',
      seenAt: later(60).toISOString(),
    })
    expect(await workerPresence(store.db, later(60 + STALE_AFTER_SECONDS + 1))).toMatchObject({
      state: 'stale',
      seenAt: later(60).toISOString(),
    })
    const { rows } = await store.pool.query(
      `SELECT count(*)::int AS total FROM notification_worker_heartbeats WHERE worker_id = $1`,
      [worker],
    )
    expect(rows[0].total).toBe(1)
    await clearHeartbeat(store.db, worker)
    const after = await store.pool.query(
      `SELECT count(*)::int AS total FROM notification_worker_heartbeats WHERE worker_id = $1`,
      [worker],
    )
    expect(after.rows[0].total).toBe(0)
  })

  it('refuses a mode that is not a real delivery mode', async () => {
    await expect(
      store.pool.query(
        `INSERT INTO notification_worker_heartbeats (worker_id, mode, started_at, seen_at)
         VALUES ($1, 'disabled', now(), now())`,
        [randomUUID()],
      ),
    ).rejects.toThrow(/check constraint/)
  })
})
