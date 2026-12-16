import type { Endpoint, PayloadRequest } from 'payload'
import { env } from '@/config/env'
import { hasRole, staffUser } from '@/domains/identity/access'
import { logSecurityEvent } from '@/domains/protection/securityLog'
import { consumeLimit, ProtectionUnavailableError } from '@/domains/protection/store'
import { currentRoute } from './NotificationSettings'
import { alertKindOf, databaseOf, notificationStatus } from './notificationStatus'
import { requeueForEnquiry } from './outbox'

export const RETRY_RULE = { limit: 10, windowSeconds: 600 }

const refuse = (error: string, status: number) => Response.json({ error }, { status })

function sameOrigin(req: PayloadRequest): boolean {
  const origin = req.headers.get('origin')
  return origin !== null && origin === new URL(env.SERVER_URL).origin
}

async function withinLimit(req: PayloadRequest, userId: number): Promise<boolean | null> {
  try {
    return (await consumeLimit(req.payload, `notify-retry:user:${userId}`, RETRY_RULE)).allowed
  } catch (error) {
    if (error instanceof ProtectionUnavailableError) return null
    throw error
  }
}

async function readableEnquiry(req: PayloadRequest, id: number) {
  try {
    return await req.payload.findByID({
      collection: 'quote-requests',
      id,
      depth: 0,
      overrideAccess: false,
      user: req.user,
      select: { kind: true },
    })
  } catch {
    return null
  }
}

export const retryNotifications: Endpoint = {
  path: '/:id/notifications/retry',
  method: 'post',
  handler: async (req) => {
    const user = staffUser(req)
    if (!user || !hasRole(req, 'admin', 'sales')) return refuse('forbidden', 403)
    if (!sameOrigin(req)) {
      logSecurityEvent(req.payload, 'body-rejected', {
        route: 'notifications-retry',
        client: 'staff',
        reason: 'origin',
      })
      return refuse('forbidden', 403)
    }
    const id = Number(req.routeParams?.id)
    if (!Number.isSafeInteger(id) || id < 1) return refuse('not-found', 404)
    const allowed = await withinLimit(req, Number(user.id))
    if (allowed === null) return refuse('unavailable', 503)
    if (!allowed) return refuse('rate-limited', 429)
    const enquiry = await readableEnquiry(req, id)
    if (!enquiry) return refuse('not-found', 404)
    const kind = alertKindOf(enquiry.kind)
    const route = await currentRoute(req.payload, kind)
    if (!route.enabled) return refuse('notifications-disabled', 409)
    if (route.recipients.length === 0) return refuse('no-recipients', 409)
    const requeued = await databaseOf(req.payload).transaction((tx) =>
      requeueForEnquiry(tx, {
        quoteId: id,
        kind,
        recipients: route.recipients,
        userId: Number(user.id),
        now: new Date(),
      }),
    )
    req.payload.logger.info({ notifications: 'retry-requested', enquiry: id, requeued })
    return Response.json({ requeued, status: await notificationStatus(req.payload, id, kind) })
  },
}
