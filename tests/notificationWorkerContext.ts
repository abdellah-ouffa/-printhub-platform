import { randomUUID } from 'node:crypto'
import { vi } from 'vitest'
import type { Reservation } from '@/domains/notifications/budget'
import type { AlertContent } from '@/domains/notifications/alertTemplate'
import { createMailGate } from '@/domains/notifications/mailGate'
import { readMailSettings, type ActiveMailSettings } from '@/domains/notifications/mailSettings'
import type { Route } from '@/domains/notifications/outbox'
import { runOnce, type WorkerContext } from '@/domains/notifications/worker'

export const TEAM = ['first@example.test', 'second@example.test']
export const ROUTE: Route = { enabled: true, recipients: TEAM, locale: 'fr' }
const settings = readMailSettings({
  EMAIL_MODE: 'catcher',
  EMAIL_CATCHER_HOST: 'mailpit',
  EMAIL_FROM_ADDRESS: 'alerts@example.test',
  EMAIL_ALLOWED_RECIPIENTS: TEAM.join(','),
  SERVER_URL: 'http://localhost:3000',
}) as ActiveMailSettings

const later = (seconds: number) => new Date(Date.now() + seconds * 1000)

export function context(
  db: WorkerContext['db'],
  options: {
    route?: Route
    send?: (mail: unknown) => Promise<unknown>
    quota?: boolean
    clock?: () => Date
    reserve?: (count: number) => Promise<Reservation>
  } = {},
) {
  const sendMail = vi.fn(
    options.send ??
      (async (mail: { to: string[] }) => ({
        accepted: mail.to,
        rejected: [],
        messageId: '<sent@example.test>',
      })),
  )
  const content = (id: number): AlertContent => ({
    id,
    reference: `PH-${id}`,
    kind: 'quote',
    receivedAt: '2026-12-16T10:00:00.000Z',
    name: 'Test',
    customerLocale: 'fr',
    service: null,
    category: null,
    quantity: null,
    dimensions: null,
    deadline: null,
    preferredDate: null,
    files: 0,
  })
  const ctx: WorkerContext = {
    db,
    owner: randomUUID(),
    clock: options.clock ?? (() => new Date()),
    random: () => 0.5,
    gate: createMailGate({
      settings,
      transport: { sendMail: sendMail as (mail: unknown) => Promise<unknown> },
      reserve:
        options.reserve ??
        (async () => (options.quota === false ? { ok: false, until: later(3600) } : { ok: true })),
    }),
    route: async () => options.route ?? ROUTE,
    content: async (id) => content(id),
    brand: { origin: 'http://localhost:3000', logo: null, domain: 'example.test' },
    log: () => undefined,
  }
  return { ctx, sendMail }
}

export async function drain(ctx: WorkerContext) {
  while ((await runOnce(ctx, 5)) > 0) {}
}
