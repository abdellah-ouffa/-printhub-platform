import { env } from '@/config/env'
import { createRateLimiter, visitorKey } from './rateLimit'

const MINUTES = 60 * 1000
const isAllowed = createRateLimiter({ maximum: 30, windowMs: 10 * MINUTES })

export type FormRejection = 'foreign-origin' | 'too-many-requests'

export function rejectPublicForm(request: Request): FormRejection | null {
  const origin = request.headers.get('origin')
  if (origin !== new URL(env.SERVER_URL).origin) return 'foreign-origin'
  return isAllowed(visitorKey(request.headers), Date.now()) ? null : 'too-many-requests'
}
