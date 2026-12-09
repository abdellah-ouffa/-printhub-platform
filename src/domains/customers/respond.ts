import {
  rejectionHeaders,
  rejectionStatus,
  type FormRejection,
} from '@/domains/enquiries/publicFormGuard'
import type { AccountError, AccountResponse, SignupField } from './customerSchemas'

const NO_STORE = { 'Cache-Control': 'no-store' }

export function signedIn(cookies: string[], status = 200): Response {
  const body: AccountResponse = { status: 'signed-in' }
  const headers = new Headers(NO_STORE)
  for (const cookie of cookies) headers.append('Set-Cookie', cookie)
  return Response.json(body, { status, headers })
}

export function refuse(status: number, error: AccountError, fields?: SignupField[]): Response {
  const body: AccountResponse = fields ? { error, fields } : { error }
  return Response.json(body, { status, headers: NO_STORE })
}

function accountError(rejection: FormRejection): AccountError {
  if (rejection === 'too-many-requests') return 'too-many-requests'
  return rejection === 'unavailable' ? 'server-error' : 'invalid-form'
}

export function refuseForm(rejection: FormRejection): Response {
  const body: AccountResponse = { error: accountError(rejection) }
  return Response.json(body, {
    status: rejectionStatus(rejection),
    headers: rejectionHeaders(rejection),
  })
}
