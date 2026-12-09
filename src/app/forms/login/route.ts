import { APIError } from 'payload'
import { loginSchema } from '@/domains/customers/customerSchemas'
import { refuse, refuseForm, signedIn } from '@/domains/customers/respond'
import { sessionCookie } from '@/domains/customers/session'
import { acceptJson } from '@/domains/enquiries/publicFormGuard'
import type { LoginFormContext } from '@/domains/protection/loginLimits'

const TOO_MANY = 429
const UNAVAILABLE = 503

function refuseLogin(error: unknown): Response {
  const status = error instanceof APIError ? error.status : null
  if (status === TOO_MANY) return refuse(TOO_MANY, 'too-many-requests')
  if (status === UNAVAILABLE) return refuse(UNAVAILABLE, 'server-error')
  return refuse(401, 'invalid-credentials')
}

export async function POST(request: Request): Promise<Response> {
  const accepted = await acceptJson(request, 'login')
  if (typeof accepted === 'string') return refuseForm(accepted)
  const input = loginSchema.safeParse(accepted.body)
  if (!input.success) return refuse(401, 'invalid-credentials')
  const claimProblem = await accepted.claim()
  if (claimProblem) return refuseForm(claimProblem)

  const { payload } = accepted
  const context: LoginFormContext = { loginForm: {} }
  try {
    const { token } = await payload.login({
      collection: 'customers',
      data: input.data,
      req: { headers: request.headers },
      context,
    })
    if (!token) return refuse(401, 'invalid-credentials')
    const device = context.loginForm?.deviceCookie
    return signedIn([sessionCookie(payload, token), ...(device ? [device] : [])])
  } catch (error) {
    return refuseLogin(error)
  }
}
