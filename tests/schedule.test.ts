import { describe, expect, it } from 'vitest'
import { isScheduledNow, isScheduleOrdered } from '@/domains/publishing/schedule'

const now = new Date('2026-12-02T12:00:00Z')
const past = '2026-12-01T12:00:00Z'
const future = '2026-12-03T12:00:00Z'

describe('campaign schedule', () => {
  it.each([
    [{ startsAt: null, endsAt: null }, true],
    [{ startsAt: past, endsAt: future }, true],
    [{ startsAt: future, endsAt: null }, false],
    [{ startsAt: null, endsAt: past }, false],
    [{ startsAt: now.toISOString(), endsAt: null }, true],
    [{ startsAt: null, endsAt: now.toISOString() }, false],
  ])('evaluates %o as %s', (schedule, expected) => {
    expect(isScheduledNow(schedule, now)).toBe(expected)
  })

  it('rejects an end that is not after the start', () => {
    expect(isScheduleOrdered({ startsAt: future, endsAt: past })).toBe(false)
    expect(isScheduleOrdered({ startsAt: past, endsAt: past })).toBe(false)
    expect(isScheduleOrdered({ startsAt: past, endsAt: null })).toBe(true)
  })
})
