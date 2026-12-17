import { setTimeout as wait } from 'node:timers/promises'
import type { Locale } from '@/config/locales'
import { renderAlert, type AlertContent } from './alertTemplate'
import { holdProvider, type TransactionalDb } from './budget'
import type { MailGate, SendOutcome } from './mailGate'
import {
  claimDeliveries,
  completeDelivery,
  markSending,
  queueSummary,
  recoverExpiredLeases,
  type AlertKind,
  type ClaimedDelivery,
  type Completion,
  type Route,
} from './outbox'
import type { Failure } from './smtpOutcome'
import { LONGEST_SEND_SECONDS } from './smtpTransport'

export const MAX_ATTEMPTS = 6
export const MAX_QUOTA_WAITS = 48
export const PROVIDER_PAUSE_SECONDS = 3600
export const LEASE_SECONDS = LONGEST_SEND_SECONDS + 30
const SUMMARY_EVERY_MS = 60_000

export type WorkerContext = {
  db: TransactionalDb
  gate: MailGate
  owner: string
  clock: () => Date
  route: (kind: AlertKind) => Promise<Route>
  content: (quoteId: number, kind: AlertKind, locale: Locale) => Promise<AlertContent | null>
  brand: { origin: string; logo: string | null; domain: string }
  log: (entry: Record<string, unknown>) => void
  random: () => number
}

export function backoffSeconds(attempts: number, random: () => number): number {
  const capped = Math.min(60 * 2 ** Math.max(0, attempts - 1), 3600)
  return Math.round(capped * (0.8 + 0.4 * random()))
}

function afterQuota(ctx: WorkerContext, delivery: ClaimedDelivery): Completion {
  if (delivery.quotaWaits + 1 >= MAX_QUOTA_WAITS) {
    return { status: 'failed', error: 'provider-quota', attempted: true }
  }
  return {
    status: 'queued',
    error: 'provider-quota',
    nextAttemptAt: new Date(ctx.clock().getTime() + PROVIDER_PAUSE_SECONDS * 1000),
    quotaWait: true,
  }
}

function afterFailure(ctx: WorkerContext, delivery: ClaimedDelivery, failure: Failure): Completion {
  if (failure.code === 'provider-quota') return afterQuota(ctx, delivery)
  const attempts = delivery.attempts + 1
  if (failure.transient && attempts < MAX_ATTEMPTS) {
    const delay = backoffSeconds(attempts, ctx.random) * 1000
    return {
      status: 'retry',
      error: failure.code,
      nextAttemptAt: new Date(ctx.clock().getTime() + delay),
    }
  }
  return { status: 'failed', error: failure.code, attempted: true }
}

function completionFor(
  ctx: WorkerContext,
  delivery: ClaimedDelivery,
  outcome: SendOutcome,
): Completion | null {
  switch (outcome.status) {
    case 'disabled':
      return { status: 'held', error: 'delivery-disabled' }
    case 'blocked':
      return { status: 'blocked', error: outcome.reason }
    case 'deferred':
      return { status: 'queued', error: 'quota-wait', nextAttemptAt: outcome.until }
    case 'abandoned':
      return null
    case 'failed':
      return afterFailure(ctx, delivery, outcome.failure)
    case 'sent': {
      const result = outcome.outcomes.get(delivery.recipient)
      if (result?.accepted) return { status: 'accepted', messageId: outcome.messageId }
      return afterFailure(
        ctx,
        delivery,
        result ? result.failure : { transient: false, code: 'unconfirmed' },
      )
    }
  }
}

async function settle(ctx: WorkerContext, delivery: ClaimedDelivery, completion: Completion) {
  if (completion.status === 'queued' && completion.quotaWait) {
    await holdProvider(ctx.db, {
      now: ctx.clock(),
      until: completion.nextAttemptAt,
      reason: 'provider-quota',
    })
  }
  const recorded = await completeDelivery(ctx.db, delivery.id, ctx.owner, completion, ctx.clock())
  ctx.log({
    delivery: delivery.id,
    status: completion.status,
    problem: 'error' in completion ? completion.error : undefined,
    recorded,
  })
}

type Prepared =
  | { status: 'cancelled' | 'held'; error: string }
  | { status: 'ready'; content: AlertContent; locale: Locale }

async function prepared(ctx: WorkerContext, delivery: ClaimedDelivery): Promise<Prepared> {
  if (delivery.quoteId === null) return { status: 'cancelled', error: 'enquiry-deleted' } as const
  const route = await ctx.route(delivery.kind)
  if (!route.enabled) return { status: 'held', error: 'notifications-disabled' } as const
  if (!route.recipients.includes(delivery.recipient)) {
    return { status: 'cancelled', error: 'recipient-removed' } as const
  }
  const content = await ctx.content(delivery.quoteId, delivery.kind, route.locale)
  if (!content) return { status: 'cancelled', error: 'enquiry-deleted' } as const
  return { status: 'ready', content, locale: route.locale }
}

export async function processDelivery(ctx: WorkerContext, delivery: ClaimedDelivery) {
  const ready = await prepared(ctx, delivery)
  if (ready.status !== 'ready') return settle(ctx, delivery, ready)
  const rendered = renderAlert(ready.content, ready.locale, ctx.brand)
  const outcome = await ctx.gate(
    {
      to: [delivery.recipient],
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      messageId: `<${delivery.eventKey.replace(':', '.')}.${delivery.id}@${ctx.brand.domain}>`,
      headers: { 'Auto-Submitted': 'auto-generated', 'X-PrintHub-Event': delivery.eventKey },
    },
    'enquiry-alert',
    () => markSending(ctx.db, delivery.id, ctx.owner, ctx.clock()),
  )
  const completion = completionFor(ctx, delivery, outcome)
  if (completion) return settle(ctx, delivery, completion)
  ctx.log({ delivery: delivery.id, status: 'lease-lost' })
}

export async function runOnce(ctx: WorkerContext, concurrency: number): Promise<number> {
  const recovered = await recoverExpiredLeases(ctx.db, ctx.clock(), MAX_ATTEMPTS)
  if (recovered.requeued || recovered.unconfirmed) ctx.log({ recovered })
  const claimed = await claimDeliveries(ctx.db, {
    owner: ctx.owner,
    now: ctx.clock(),
    leaseSeconds: LEASE_SECONDS,
    limit: concurrency,
  })
  await Promise.all(
    claimed.map((delivery) =>
      processDelivery(ctx, delivery).catch(() =>
        ctx.log({ delivery: delivery.id, status: 'interrupted' }),
      ),
    ),
  )
  return claimed.length
}

export async function runWorker(
  ctx: WorkerContext,
  options: { concurrency: number; pollMs: number; signal: AbortSignal },
): Promise<void> {
  const { concurrency, pollMs, signal } = options
  let lastSummary = 0
  let pause = pollMs
  while (!signal.aborted) {
    try {
      const handled = await runOnce(ctx, concurrency)
      if (Date.now() - lastSummary >= SUMMARY_EVERY_MS) {
        ctx.log({ queue: await queueSummary(ctx.db, ctx.clock()) })
        lastSummary = Date.now()
      }
      pause = pollMs
      if (handled > 0) continue
    } catch {
      ctx.log({ status: 'worker-error' })
      pause = Math.min(pause * 2, 60_000)
    }
    await wait(pause, undefined, { signal }).catch(() => undefined)
  }
}
