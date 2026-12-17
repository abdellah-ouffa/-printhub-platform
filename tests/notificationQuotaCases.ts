import { afterAll, afterEach, describe, expect, it } from 'vitest'
import { reserveBudget } from '@/domains/notifications/budget'
import { recordEnquiryEvent, requeueForEnquiry } from '@/domains/notifications/outbox'
import {
  MAX_ATTEMPTS,
  MAX_QUOTA_WAITS,
  PROVIDER_PAUSE_SECONDS,
  runOnce,
} from '@/domains/notifications/worker'
import { cleanUp, createEnquiry, DATABASE_URL, deliveries, instance } from './notificationDb'
import { context, drain, ROUTE, TEAM } from './notificationWorkerContext'

const HOURLY_REPLY =
  '550 Domain printhub.example has exceeded the max emails per hour (10/10 (100%)) allowed.  Message discarded.'

const quotaAtRecipient = (to: string[]) =>
  Object.assign(new Error('Can not send mail to all recipients'), {
    code: 'EENVELOPE',
    responseCode: 550,
    response: HOURLY_REPLY,
    rejected: to,
    rejectedErrors: to.map((recipient) =>
      Object.assign(new Error('Recipient command failed'), {
        code: 'EENVELOPE',
        responseCode: 550,
        response: HOURLY_REPLY,
        recipient,
      }),
    ),
  })

const base = 2600 + Math.floor(Math.random() * 300)
let eras = 0
const era = () => new Date(Date.UTC(base + (eras += 1), 0, 1))

describe.skipIf(!DATABASE_URL)('recovery from a provider quota', () => {
  const store = instance()
  const LIMITS = [{ windowSeconds: 3600, limit: 100 }]

  const clockAt = (start: Date) => {
    let offset = 0
    return {
      now: () => new Date(start.getTime() + offset * 1000),
      advance: (seconds: number) => {
        offset += seconds
      },
    }
  }

  const worker = (clock: () => Date, send: (mail: { to: string[] }) => Promise<unknown>) =>
    context(store.db, {
      clock,
      send: send as (mail: unknown) => Promise<unknown>,
      reserve: (count) =>
        reserveBudget(store.db, { now: clock(), limits: LIMITS, count, purpose: 'test' }),
    })

  const accept = async (mail: { to: string[] }) => ({
    accepted: mail.to,
    rejected: [],
    messageId: '<accepted@example.test>',
  })
  const refuse = async (mail: { to: string[] }) => {
    throw quotaAtRecipient(mail.to)
  }
  const refuseTogether = (expected: number) => {
    let arrived = 0
    let release = () => {}
    const together = new Promise<void>((resolve) => {
      release = resolve
    })
    return async (mail: { to: string[] }) => {
      arrived += 1
      if (arrived >= expected) release()
      await Promise.race([together, new Promise((resolve) => setTimeout(resolve, 2000))])
      throw quotaAtRecipient(mail.to)
    }
  }

  afterEach(() => cleanUp(store.pool))
  afterAll(async () => {
    await cleanUp(store.pool)
    await store.pool.query(`DELETE FROM mail_provider_holds WHERE held_from > '2300-01-01'`)
    await store.pool.query(`DELETE FROM mail_budget_reservations WHERE reserved_at > '2300-01-01'`)
    await store.pool.end()
  })

  it('waits durably, survives a worker restart and sends each recipient once', async () => {
    const clock = clockAt(era())
    const quoteId = await createEnquiry(store.pool)
    await recordEnquiryEvent(store.db, { quoteId, kind: 'quote', route: ROUTE })

    const before = worker(clock.now, refuseTogether(2))
    await drain(before.ctx)
    expect(before.sendMail).toHaveBeenCalledTimes(2)
    const waiting = await deliveries(store.pool, quoteId)
    expect(waiting.map((row) => [row.status, row.attempts, row.last_error])).toEqual([
      ['queued', 0, 'provider-quota'],
      ['queued', 0, 'provider-quota'],
    ])
    for (const row of waiting) {
      expect(new Date(row.next_attempt_at).getTime()).toBe(
        clock.now().getTime() + PROVIDER_PAUSE_SECONDS * 1000,
      )
    }

    clock.advance(600)
    const laterId = await createEnquiry(store.pool, 'contact')
    await recordEnquiryEvent(store.db, { quoteId: laterId, kind: 'contact', route: ROUTE })
    const restarted = worker(clock.now, accept)
    await drain(restarted.ctx)
    expect(restarted.sendMail).not.toHaveBeenCalled()
    expect((await deliveries(store.pool, laterId)).map((row) => row.last_error)).toEqual([
      'quota-wait',
      'quota-wait',
    ])

    clock.advance(PROVIDER_PAUSE_SECONDS)
    const recovered = worker(clock.now, accept)
    await drain(recovered.ctx)
    await drain(recovered.ctx)
    const sent = recovered.sendMail.mock.calls.map(([mail]) => (mail as { to: string[] }).to[0])
    expect(sent.sort()).toEqual([...TEAM, ...TEAM].sort())
    for (const id of [quoteId, laterId]) {
      const rows = await deliveries(store.pool, id)
      expect(rows.map((row) => row.status)).toEqual(['accepted', 'accepted'])
    }
    expect((await deliveries(store.pool, quoteId)).map((row) => row.attempts)).toEqual([1, 1])
    const events = await store.pool.query(
      `SELECT count(*)::int AS total FROM notification_events WHERE event_key = $1`,
      [`enquiry-created:${quoteId}`],
    )
    expect(events.rows[0].total).toBe(1)
    await drain(recovered.ctx)
    expect(recovered.sendMail).toHaveBeenCalledTimes(4)
  })

  it('does not spend the transient retry budget and stops visibly after a bounded wait', async () => {
    const clock = clockAt(era())
    const quoteId = await createEnquiry(store.pool)
    await recordEnquiryEvent(store.db, {
      quoteId,
      kind: 'quote',
      route: { ...ROUTE, recipients: [TEAM[0]!] },
    })
    const blocked = worker(clock.now, refuse)
    for (let wait = 1; wait < MAX_QUOTA_WAITS; wait += 1) {
      await runOnce(blocked.ctx, 1)
      const [row] = await deliveries(store.pool, quoteId)
      expect([row?.status, row?.attempts]).toEqual(['queued', 0])
      clock.advance(PROVIDER_PAUSE_SECONDS)
    }
    expect(MAX_QUOTA_WAITS).toBeGreaterThan(MAX_ATTEMPTS)
    await runOnce(blocked.ctx, 1)
    const [row] = await deliveries(store.pool, quoteId)
    expect([row?.status, row?.last_error]).toEqual(['failed', 'provider-quota'])
    clock.advance(PROVIDER_PAUSE_SECONDS)
    await drain(worker(clock.now, accept).ctx)
    expect((await deliveries(store.pool, quoteId))[0]?.status).toBe('failed')
  })

  it('keeps administratively held deliveries paused until staff send them again', async () => {
    const clock = clockAt(era())
    const quoteId = await createEnquiry(store.pool)
    await recordEnquiryEvent(store.db, { quoteId, kind: 'quote', route: ROUTE })
    const paused = context(store.db, { clock: clock.now, route: { ...ROUTE, enabled: false } })
    await drain(paused.ctx)
    expect((await deliveries(store.pool, quoteId)).map((row) => row.status)).toEqual([
      'held',
      'held',
    ])
    const resumed = worker(clock.now, accept)
    await drain(resumed.ctx)
    expect(resumed.sendMail).not.toHaveBeenCalled()
    const { rows: users } = await store.pool.query(`SELECT id FROM users ORDER BY id LIMIT 1`)
    await store.db.transaction((tx) =>
      requeueForEnquiry(tx, {
        quoteId,
        kind: 'quote',
        recipients: TEAM,
        userId: users[0]?.id ?? null,
        now: clock.now(),
      }),
    )
    await drain(resumed.ctx)
    expect((await deliveries(store.pool, quoteId)).map((row) => row.status)).toEqual([
      'accepted',
      'accepted',
    ])
  })
})
