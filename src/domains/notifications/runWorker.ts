import { randomUUID } from 'node:crypto'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import config from '@payload-config'
import { getPayload } from 'payload'
import { alertContent } from './alertContent'
import { reserveBudget, type TransactionalDb } from './budget'
import { createMailGate } from './mailGate'
import { mailSettings } from './mailSettings'
import { currentRoute } from './NotificationSettings'
import { createSmtpTransport } from './smtpTransport'
import { runWorker } from './worker'
import { clearHeartbeat, HEARTBEAT_EVERY_MS, recordHeartbeat } from './workerPresence'

const settings = mailSettings()
if (settings.mode === 'disabled') {
  process.stdout.write(
    'Email delivery is disabled (EMAIL_MODE=disabled). The worker has nothing to do.\n',
  )
  process.exit(0)
}
if (settings.mode === 'invalid') {
  process.stderr.write(`Email configuration is incomplete: ${settings.problems.join('; ')}.\n`)
  process.exit(78)
}

const requested = Number(process.env.NOTIFICATION_WORKER_CONCURRENCY ?? 2)
const concurrency = Number.isSafeInteger(requested) ? Math.min(Math.max(requested, 1), 5) : 2
const payload = await getPayload({ config })
const db = (payload.db as unknown as PostgresAdapter).drizzle as unknown as TransactionalDb
const transport = createSmtpTransport(settings.transport)
const controller = new AbortController()
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => controller.abort())
}

const owner = randomUUID()
const clock = () => new Date()
const startedAt = clock()
const beat = () =>
  recordHeartbeat(db, { worker: owner, mode: settings.mode, startedAt, now: clock() }).catch(() =>
    payload.logger.warn({ notifications: 'heartbeat-failed' }),
  )
await beat()
const heartbeat = setInterval(beat, HEARTBEAT_EVERY_MS)
payload.logger.info({ notifications: 'worker-started', mode: settings.mode, concurrency })

await runWorker(
  {
    db,
    owner,
    clock,
    random: Math.random,
    gate: createMailGate({
      settings,
      transport,
      reserve: (count) =>
        reserveBudget(db, {
          now: clock(),
          limits: settings.limits,
          count,
          purpose: 'enquiry-alert',
        }),
    }),
    route: (kind) => currentRoute(payload, kind),
    content: (quoteId, kind, locale) => alertContent(payload, quoteId, kind, locale),
    brand: {
      origin: settings.origin,
      logo: `${settings.origin}/brand/printhub-logo-email.png`,
      domain: settings.from.address.slice(settings.from.address.indexOf('@') + 1),
    },
    log: (entry) => payload.logger.info({ notifications: entry }),
  },
  { concurrency, pollMs: 5000, signal: controller.signal },
)

clearInterval(heartbeat)
await clearHeartbeat(db, owner).catch(() => undefined)
transport.close()
payload.logger.info({ notifications: 'worker-stopped' })
await payload.destroy()
process.exit(0)
