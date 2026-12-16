import { randomUUID } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import { afterAll, afterEach, describe, expect, it } from 'vitest'
import {
  cancelForEnquiry,
  claimDeliveries,
  completeDelivery,
  markSending,
  recordEnquiryEvent,
  recoverExpiredLeases,
  requeueForEnquiry,
} from '@/domains/notifications/outbox'
import { MAX_ATTEMPTS, runOnce, type WorkerContext } from '@/domains/notifications/worker'
import { cleanUp, createEnquiry, DATABASE_URL, deliveries, instance } from './notificationDb'
import { context, drain, ROUTE, TEAM } from './notificationWorkerContext'

describe.skipIf(!DATABASE_URL)('notification outbox', () => {
  const first = instance()
  const second = instance()

  afterEach(() => cleanUp(first.pool))
  afterAll(async () => {
    await cleanUp(first.pool)
    await Promise.all([first.pool.end(), second.pool.end()])
  })

  it('rolls the event back with the enquiry', async () => {
    let quoteId = 0
    await expect(
      first.db.transaction(async (tx) => {
        const { rows } = await tx.execute(
          sql`INSERT INTO quote_requests (reference, submission_key, name, contact, kind)
            VALUES (${`T-rollback-${randomUUID()}`}, ${randomUUID()}, 'A', 'a@example.test', 'quote')
            RETURNING id`,
        )
        quoteId = Number((rows[0] as { id: number }).id)
        await recordEnquiryEvent(tx, { quoteId, kind: 'quote', route: ROUTE })
        throw new Error('artwork failed')
      }),
    ).rejects.toThrow('artwork failed')
    const { rows } = await first.pool.query(
      `SELECT count(*)::int AS total FROM notification_events WHERE event_key = $1`,
      [`enquiry-created:${quoteId}`],
    )
    expect(rows[0].total).toBe(0)
  })

  it('records one event and one delivery per recipient under concurrency', async () => {
    const quoteId = await createEnquiry(first.pool)
    const results = await Promise.all(
      Array.from({ length: 6 }, (_, index) =>
        recordEnquiryEvent((index % 2 ? first : second).db, {
          quoteId,
          kind: 'quote',
          route: ROUTE,
        }),
      ),
    )
    expect(results.filter((id) => id !== null)).toHaveLength(1)
    expect((await deliveries(first.pool, quoteId)).map((row) => row.status)).toEqual([
      'queued',
      'queued',
    ])
  })

  it('records disabled and unrouted intake without deliveries', async () => {
    const off = await createEnquiry(first.pool)
    const empty = await createEnquiry(first.pool, 'contact')
    await recordEnquiryEvent(first.db, {
      quoteId: off,
      kind: 'quote',
      route: { ...ROUTE, enabled: false },
    })
    await recordEnquiryEvent(first.db, {
      quoteId: empty,
      kind: 'contact',
      route: { ...ROUTE, recipients: [] },
    })
    const { rows } = await first.pool.query(
      `SELECT routing FROM notification_events WHERE event_key = ANY($1::text[]) ORDER BY id`,
      [[`enquiry-created:${off}`, `enquiry-created:${empty}`]],
    )
    expect(rows.map((row) => row.routing)).toEqual(['disabled', 'unrouted'])
    expect(await deliveries(first.pool, off)).toEqual([])
  })

  it('cannot see or send anything before the intake transaction commits', async () => {
    const client = await first.pool.connect()
    const { ctx, sendMail } = context(second.db)
    try {
      await client.query('BEGIN')
      const quoteId = await createEnquiry(client)
      await client.query(
        `INSERT INTO notification_events (event_key, quote_request_id, kind, routing)
         VALUES ($1, $2, 'quote', 'routed')`,
        [`enquiry-created:${quoteId}`, quoteId],
      )
      await client.query(
        `INSERT INTO notification_deliveries (event_id, recipient, status)
         SELECT id, $2, 'queued' FROM notification_events WHERE event_key = $1`,
        [`enquiry-created:${quoteId}`, TEAM[0]],
      )
      expect(await runOnce(ctx, 5)).toBe(0)
      expect(sendMail).not.toHaveBeenCalled()
      await client.query('COMMIT')
      expect(await runOnce(ctx, 5)).toBe(1)
      expect(sendMail).toHaveBeenCalledTimes(1)
    } finally {
      client.release()
    }
  })

  it('lets two workers claim each delivery exactly once', async () => {
    for (let index = 0; index < 6; index += 1) {
      const quoteId = await createEnquiry(first.pool)
      await recordEnquiryEvent(first.db, { quoteId, kind: 'quote', route: ROUTE })
    }
    const claim = async (db: WorkerContext['db'], owner: string) => {
      const ids: number[] = []
      for (;;) {
        const batch = await claimDeliveries(db, {
          owner,
          now: new Date(),
          leaseSeconds: 60,
          limit: 2,
        })
        if (batch.length === 0) return ids
        ids.push(...batch.map((delivery) => delivery.id))
      }
    }
    const [a, b] = await Promise.all([
      claim(first.db, randomUUID()),
      claim(second.db, randomUUID()),
    ])
    expect(a.length + b.length).toBe(12)
    expect(new Set([...a, ...b]).size).toBe(12)
  })

  it('requeues interrupted work but never resends after an unconfirmed send', async () => {
    const quoteId = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId, kind: 'quote', route: ROUTE })
    const owner = randomUUID()
    const now = new Date()
    const [one, two] = await claimDeliveries(first.db, { owner, now, leaseSeconds: 1, limit: 2 })
    expect(await markSending(first.db, two!.id, owner, now)).toBe(true)
    const expired = new Date(now.getTime() + 5000)
    expect(await recoverExpiredLeases(second.db, expired, MAX_ATTEMPTS)).toEqual({
      requeued: 1,
      unconfirmed: 1,
    })
    const rows = await deliveries(first.pool, quoteId)
    expect(rows.map((row) => [row.status, row.last_error, row.attempts])).toEqual([
      ['retry', 'interrupted', 1],
      ['failed', 'unconfirmed', 1],
    ])
    expect(
      await completeDelivery(
        first.db,
        one!.id,
        owner,
        { status: 'accepted', messageId: null },
        now,
      ),
    ).toBe(false)
  })

  it('records accepted, retried, quota-delayed, paused and revoked deliveries', async () => {
    const accepted = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId: accepted, kind: 'quote', route: ROUTE })
    const ok = context(first.db)
    await drain(ok.ctx)
    expect(ok.sendMail).toHaveBeenCalledTimes(2)
    const sent = ok.sendMail.mock.calls.map(([mail]) => (mail as { envelope: unknown }).envelope)
    expect(sent).toEqual([
      { from: 'alerts@example.test', to: [TEAM[0]] },
      { from: 'alerts@example.test', to: [TEAM[1]] },
    ])
    expect((await deliveries(first.pool, accepted)).map((row) => row.status)).toEqual([
      'accepted',
      'accepted',
    ])

    const transient = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId: transient, kind: 'quote', route: ROUTE })
    const down = context(first.db, {
      send: async () => Promise.reject(Object.assign(new Error('down'), { code: 'ECONNECTION' })),
    })
    await drain(down.ctx)
    const retried = await deliveries(first.pool, transient)
    expect(retried.map((row) => [row.status, row.last_error, row.attempts])).toEqual([
      ['retry', 'connection', 1],
      ['retry', 'connection', 1],
    ])
    expect(retried[0]!.next_attempt_at.getTime()).toBeGreaterThan(Date.now() + 30_000)

    const limited = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId: limited, kind: 'quote', route: ROUTE })
    const quota = context(first.db, { quota: false })
    await drain(quota.ctx)
    expect(quota.sendMail).not.toHaveBeenCalled()
    expect(
      (await deliveries(first.pool, limited)).map((row) => [row.status, row.attempts]),
    ).toEqual([
      ['queued', 0],
      ['queued', 0],
    ])

    const paused = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId: paused, kind: 'quote', route: ROUTE })
    const routeChange = context(first.db, {
      route: { enabled: true, recipients: [TEAM[1]!], locale: 'fr' },
    })
    await drain(routeChange.ctx)
    expect(
      (await deliveries(first.pool, paused)).map((row) => [row.status, row.last_error]),
    ).toEqual([
      ['cancelled', 'recipient-removed'],
      ['accepted', null],
    ])
    expect(routeChange.sendMail).toHaveBeenCalledTimes(1)
  })

  it('pauses deliveries while alerts are disabled and fails permanent refusals', async () => {
    const quoteId = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId, kind: 'quote', route: ROUTE })
    await drain(context(first.db, { route: { ...ROUTE, enabled: false } }).ctx)
    expect((await deliveries(first.pool, quoteId)).map((row) => row.status)).toEqual([
      'held',
      'held',
    ])

    const refused = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId: refused, kind: 'quote', route: ROUTE })
    await drain(
      context(first.db, {
        send: async (mail) => ({
          accepted: [],
          rejected: (mail as { to: string[] }).to,
          rejectedErrors: [{ recipient: (mail as { to: string[] }).to[0], responseCode: 550 }],
        }),
      }).ctx,
    )
    expect(
      (await deliveries(first.pool, refused)).map((row) => [row.status, row.last_error]),
    ).toEqual([
      ['failed', 'recipient-rejected'],
      ['failed', 'recipient-rejected'],
    ])
  })

  it('retries only recipients that were not accepted and audits the request', async () => {
    const quoteId = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId, kind: 'quote', route: ROUTE })
    await drain(
      context(first.db, {
        send: async (mail) => {
          const [to] = (mail as { to: string[] }).to
          if (to === TEAM[1]) throw Object.assign(new Error('no'), { responseCode: 550 })
          return { accepted: [to], rejected: [] }
        },
      }).ctx,
    )
    const { rows: users } = await first.pool.query(`SELECT id FROM users ORDER BY id LIMIT 1`)
    const userId = users[0]?.id ?? null
    const requeued = await first.db.transaction((tx) =>
      requeueForEnquiry(tx, { quoteId, kind: 'quote', recipients: TEAM, userId, now: new Date() }),
    )
    expect(requeued).toBe(1)
    const again = context(first.db)
    await drain(again.ctx)
    expect(again.sendMail).toHaveBeenCalledTimes(1)
    expect((again.sendMail.mock.calls[0]![0] as { to: string[] }).to).toEqual([TEAM[1]])
    const { rows } = await first.pool.query(
      `SELECT a.action, a.affected FROM notification_audit a
       JOIN notification_events e ON e.id = a.event_id WHERE e.event_key = $1`,
      [`enquiry-created:${quoteId}`],
    )
    expect(rows).toEqual([{ action: 'retry', affected: 1 }])
  })

  it('cancels unsent deliveries when the enquiry is deleted', async () => {
    const quoteId = await createEnquiry(first.pool)
    await recordEnquiryEvent(first.db, { quoteId, kind: 'quote', route: ROUTE })
    await cancelForEnquiry(first.db, quoteId)
    await first.pool.query(`DELETE FROM quote_requests WHERE id = $1`, [quoteId])
    const rows = await deliveries(first.pool, quoteId)
    expect(rows.map((row) => [row.status, row.last_error])).toEqual([
      ['cancelled', 'enquiry-deleted'],
      ['cancelled', 'enquiry-deleted'],
    ])
    const { ctx, sendMail } = context(first.db)
    await drain(ctx)
    expect(sendMail).not.toHaveBeenCalled()
  })
})
