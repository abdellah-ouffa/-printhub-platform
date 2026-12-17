import { describe, expect, it } from 'vitest'
import {
  canRetry,
  displayStateOf,
  eventNote,
  needsInboxCheck,
  problemOf,
  systemLines,
  waitsForWorker,
} from '@/components/admin/enquiry/alertDisplay'
import { NOTIFICATION_COPY } from '@/components/admin/enquiry/notificationCopy'
import type { NotificationStatus } from '@/domains/notifications/notificationStatus'
import type { DeliveryView } from '@/domains/notifications/outbox'
import { presenceOf, STALE_AFTER_SECONDS } from '@/domains/notifications/workerPresence'

const NOW = new Date('2026-12-17T10:00:00.000Z')
const seconds = (value: number) => new Date(NOW.getTime() - value * 1000)

const delivery = (overrides: Partial<DeliveryView> = {}): DeliveryView => ({
  state: 'accepted',
  attempts: 1,
  problem: null,
  nextAttemptAt: null,
  acceptedAt: '2026-12-17T09:59:00.000Z',
  updatedAt: '2026-12-17T09:59:00.000Z',
  ...overrides,
})

const status = (overrides: Partial<NotificationStatus> = {}): NotificationStatus => ({
  routing: { enabled: true, recipients: 1 },
  worker: { state: 'active', mode: 'smtp', seenAt: seconds(10).toISOString() },
  providerPauseUntil: null,
  event: { routing: 'routed', createdAt: NOW.toISOString(), deliveries: [delivery()] },
  retryable: false,
  ...overrides,
})

const fr = NOTIFICATION_COPY.fr
const en = NOTIFICATION_COPY.en

describe('worker presence', () => {
  it('is active while heartbeats are recent and stale once they stop', () => {
    expect(presenceOf({ mode: 'smtp', seenAt: seconds(5) }, NOW)).toEqual({
      state: 'active',
      mode: 'smtp',
      seenAt: seconds(5).toISOString(),
    })
    expect(presenceOf({ mode: 'catcher', seenAt: seconds(STALE_AFTER_SECONDS) }, NOW).state).toBe(
      'active',
    )
    expect(
      presenceOf({ mode: 'smtp', seenAt: seconds(STALE_AFTER_SECONDS + 1) }, NOW),
    ).toMatchObject({ state: 'stale', mode: 'smtp' })
    expect(presenceOf(null, NOW)).toEqual({ state: 'none' })
    expect(presenceOf({ mode: 'disabled', seenAt: seconds(1) }, NOW)).toEqual({ state: 'none' })
  })
})

describe('separate web and worker status', () => {
  it('reports an active SMTP worker even though the web server has no mailbox settings', () => {
    const lines = systemLines(status(), en, 'en')
    expect(lines.map((line) => [line.key, line.tone])).toEqual([
      ['routing', 'ok'],
      ['worker', 'ok'],
    ])
    expect(lines[0]?.value).toBe('On · 1 recipient(s)')
    expect(lines[1]?.value).toMatch(/^Active \(SMTP\) · last signal /)
    expect(lines.map((line) => line.value).join(' ')).not.toMatch(/not configured|disabled/i)
  })

  it('never treats an old accepted delivery as proof the worker is running now', () => {
    const stale = status({
      worker: { state: 'stale', mode: 'smtp', seenAt: seconds(3600).toISOString() },
    })
    const [, worker] = systemLines(stale, en, 'en')
    expect(worker).toMatchObject({ tone: 'warn' })
    expect(worker?.value).toMatch(/^No signal since /)
    const none = systemLines(status({ worker: { state: 'none' } }), fr, 'fr')[1]
    expect(none?.value).toBe('Aucun service d’envoi ne s’est signalé')
  })

  it('separates an administrative pause from a temporary provider outage', () => {
    const paused = status({ routing: { enabled: false, recipients: 1 } })
    expect(systemLines(paused, fr, 'fr')[0]?.value).toBe('En pause administrative')
    const held = delivery({ state: 'held', problem: 'notifications-disabled', acceptedAt: null })
    expect(displayStateOf(held)).toBe('paused')
    expect(problemOf(held, fr)).toBeNull()

    const provider = status({
      providerPauseUntil: '2026-12-17T11:00:00.000Z',
      event: {
        routing: 'routed',
        createdAt: NOW.toISOString(),
        deliveries: [
          delivery({
            state: 'queued',
            problem: 'provider-quota',
            acceptedAt: null,
            nextAttemptAt: '2026-12-17T11:00:00.000Z',
          }),
        ],
      },
    })
    const lines = systemLines(provider, en, 'en')
    expect(lines.map((line) => line.key)).toEqual(['routing', 'worker', 'provider'])
    expect(lines[2]?.value).toMatch(/^Temporary pause until .+, resumes automatically$/)
    expect(problemOf(provider.event!.deliveries[0]!, en)).toBe('sending provider limit reached')
    expect(systemLines(paused, fr, 'fr').map((line) => line.key)).not.toContain('provider')
  })

  it('shows each recorded outcome distinctly', () => {
    const cases: [Partial<DeliveryView>, string][] = [
      [{ state: 'queued', acceptedAt: null }, 'Waiting to send'],
      [{ state: 'retry', problem: 'timeout', acceptedAt: null }, 'Retry scheduled'],
      [{ state: 'accepted' }, 'Accepted by the SMTP server'],
      [{ state: 'held', problem: 'delivery-disabled', acceptedAt: null }, 'On hold'],
      [
        { state: 'held', problem: 'notifications-disabled', acceptedAt: null },
        'Administrative pause',
      ],
      [
        { state: 'blocked', problem: 'not-allowlisted', acceptedAt: null },
        'Blocked by configuration',
      ],
      [{ state: 'failed', problem: 'authentication', acceptedAt: null }, 'Failed'],
      [{ state: 'failed', problem: 'unconfirmed', acceptedAt: null }, 'Outcome uncertain'],
    ]
    for (const [overrides, label] of cases) {
      expect(en.states[displayStateOf(delivery(overrides))]).toBe(label)
    }
    expect(problemOf(delivery({ state: 'failed', problem: 'unconfirmed' }), en)).toBe(
      'check the inbox before retrying',
    )
    expect(en.acceptedNote).toContain('does not guarantee arrival in the inbox')
  })

  it('asks for an inbox check before retrying an uncertain send and only offers retry when routable', () => {
    const uncertain = status({
      retryable: true,
      event: {
        routing: 'routed',
        createdAt: NOW.toISOString(),
        deliveries: [delivery({ state: 'failed', problem: 'unconfirmed', acceptedAt: null })],
      },
    })
    expect(needsInboxCheck(uncertain)).toBe(true)
    expect(canRetry(uncertain)).toBe(true)
    expect(canRetry({ ...uncertain, routing: { enabled: false, recipients: 1 } })).toBe(false)
    expect(canRetry({ ...uncertain, routing: { enabled: true, recipients: 0 } })).toBe(false)
    expect(needsInboxCheck(status())).toBe(false)
    expect(canRetry(status())).toBe(false)
  })

  it('explains that queued alerts wait for a delivery service', () => {
    const queued = status({
      worker: { state: 'none' },
      event: {
        routing: 'routed',
        createdAt: NOW.toISOString(),
        deliveries: [delivery({ state: 'queued', acceptedAt: null })],
      },
    })
    expect(waitsForWorker(queued)).toBe(true)
    expect(waitsForWorker({ ...queued, worker: status().worker })).toBe(false)
    expect(eventNote(status({ event: null }), fr)).toBe(fr.noEvent)
  })
})
