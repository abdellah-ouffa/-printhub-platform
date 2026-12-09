import { ValidationError } from 'payload'
import { createCustomer, isEmailTaken } from '@/domains/customers/accounts'
import { checkSignup } from '@/domains/customers/customerSchemas'
import { refuse, refuseForm, signedIn } from '@/domains/customers/respond'
import { startSession } from '@/domains/customers/session'
import { acceptJson } from '@/domains/enquiries/publicFormGuard'
import { issueDeviceCookie } from '@/domains/protection/deviceCookie'

export async function POST(request: Request): Promise<Response> {
  const accepted = await acceptJson(request, 'signup')
  if (typeof accepted === 'string') return refuseForm(accepted)
  const input = checkSignup(accepted.body)
  if (!input.success) return refuse(422, 'invalid-form', input.fields)
  const claimProblem = await accepted.claim()
  if (claimProblem) return refuseForm(claimProblem)

  const { payload } = accepted
  if (await isEmailTaken(payload, input.data.email)) return refuse(409, 'email-taken', ['email'])
  try {
    const customerId = await createCustomer(payload, input.data)
    const session = await startSession(payload, customerId)
    return signedIn([session, issueDeviceCookie('customers', input.data.email)], 201)
  } catch (error) {
    if (error instanceof ValidationError) return refuse(409, 'email-taken', ['email'])
    payload.logger.error({
      event: 'signup-failed',
      reason: error instanceof Error ? error.name : 'unknown',
    })
    return refuse(500, 'server-error')
  }
}
