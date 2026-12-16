import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { reserveBudget } from '@/domains/notifications/budget'
import { DATABASE_URL, instance } from './notificationDb'

const HOUR = 3600
const LIMITS = [
  { windowSeconds: HOUR, limit: 3 },
  { windowSeconds: 24 * HOUR, limit: 5 },
]

const base = 2400 + Math.floor(Math.random() * 400)
let eras = 0
const era = () => new Date(Date.UTC(base + (eras += 1), 0, 1))

describe.skipIf(!DATABASE_URL)('shared sending budget', () => {
  const first = instance()
  const second = instance()

  beforeAll(async () => {
    await first.pool.query(`DELETE FROM mail_budget_reservations WHERE reserved_at > '2300-01-01'`)
  })

  afterAll(async () => {
    await first.pool.query(`DELETE FROM mail_budget_reservations WHERE reserved_at > '2300-01-01'`)
    await Promise.all([first.pool.end(), second.pool.end()])
  })

  it('waits for the oldest reservation to leave the hourly window', async () => {
    const start = era()
    const at = (seconds: number) => new Date(start.getTime() + seconds * 1000)
    const reserve = (now: Date) =>
      reserveBudget(first.db, { now, limits: LIMITS, count: 1, purpose: 'test' })
    expect(await reserve(at(0))).toEqual({ ok: true })
    expect(await reserve(at(600))).toEqual({ ok: true })
    expect(await reserve(at(1200))).toEqual({ ok: true })
    expect(await reserve(at(1800))).toEqual({ ok: false, until: at(HOUR) })
    expect(await reserve(at(HOUR - 1))).toEqual({ ok: false, until: at(HOUR) })
    expect(await reserve(at(HOUR + 1))).toEqual({ ok: true })
  })

  it('applies the daily allowance as well', async () => {
    const start = era()
    const at = (hours: number) => new Date(start.getTime() + hours * HOUR * 1000)
    const reserve = (now: Date) =>
      reserveBudget(second.db, { now, limits: LIMITS, count: 1, purpose: 'test' })
    for (const hour of [0, 2, 4, 6, 8]) expect(await reserve(at(hour))).toEqual({ ok: true })
    expect(await reserve(at(10))).toEqual({ ok: false, until: at(24) })
  })

  it('never exceeds the allowance across workers reserving at once', async () => {
    const now = era()
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, index) =>
        reserveBudget(index % 2 ? first.db : second.db, {
          now,
          limits: LIMITS,
          count: 1,
          purpose: 'test',
        }),
      ),
    )
    expect(results.filter((result) => result.ok)).toHaveLength(3)
  })

  it('refuses a batch larger than the allowance without consuming it', async () => {
    const now = era()
    expect(
      await reserveBudget(first.db, { now, limits: LIMITS, count: 4, purpose: 'test' }),
    ).toEqual({ ok: false, until: new Date(now.getTime() + HOUR * 1000) })
    expect(
      await reserveBudget(first.db, { now, limits: LIMITS, count: 3, purpose: 'test' }),
    ).toEqual({ ok: true })
  })
})
