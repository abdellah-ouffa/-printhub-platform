import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { env } from '@/config/env'
import {
  declaredLengthProblem,
  parseFormBody,
  parseJsonBody,
  readBoundedBody,
  type BodyProblem,
} from '@/domains/protection/boundedBody'
import { clientId } from '@/domains/protection/clientAddress'
import {
  FORM_TOKEN_HEADER,
  FORM_TOKEN_RENEW_HEADER,
  readFormToken,
  type FormPurpose,
  type FormToken,
} from '@/domains/protection/formTokens'
import { BODY_LIMITS } from '@/domains/protection/rules'
import { logSecurityEvent } from '@/domains/protection/securityLog'
import { claimFormToken, ProtectionUnavailableError } from '@/domains/protection/store'
import { isSubmissionAllowed } from './rateLimit'

export type FormRejection =
  | 'foreign-origin'
  | 'length-required'
  | 'too-large'
  | 'renew-token'
  | 'too-many-requests'
  | 'unavailable'
  | 'invalid-form'

export type Accepted<Body> = {
  payload: Payload
  client: string
  body: Body
  claim: (requestKey?: string | null) => Promise<FormRejection | null>
}

const STATUS: Record<FormRejection, number> = {
  'foreign-origin': 403,
  'length-required': 411,
  'too-large': 413,
  'renew-token': 403,
  'too-many-requests': 429,
  unavailable: 503,
  'invalid-form': 422,
}

export function rejectionStatus(rejection: FormRejection): number {
  return STATUS[rejection]
}

export function rejectionHeaders(rejection: FormRejection): Record<string, string> {
  const headers: Record<string, string> = { 'Cache-Control': 'no-store' }
  if (rejection === 'renew-token') headers[FORM_TOKEN_RENEW_HEADER] = '1'
  return headers
}

export function rejectionResponse(rejection: FormRejection): Response {
  return Response.json(
    { error: rejection },
    { status: rejectionStatus(rejection), headers: rejectionHeaders(rejection) },
  )
}

function bodyRejection(problem: BodyProblem): FormRejection {
  if (problem === 'length-required' || problem === 'too-large') return problem
  return problem === 'too-slow' ? 'unavailable' : 'invalid-form'
}

export type Screened = { payload: Payload; client: string; token: FormToken; route: string }

export async function screenSubmission(
  request: Request,
  purpose: FormPurpose,
  maxBytes: number,
): Promise<Screened | FormRejection> {
  if (request.headers.get('origin') !== new URL(env.SERVER_URL).origin) return 'foreign-origin'
  const payload = await getPayload({ config })
  const client = clientId(request.headers)
  const route = new URL(request.url).pathname
  const lengthProblem = declaredLengthProblem(request.headers, maxBytes)
  if (lengthProblem) {
    logSecurityEvent(payload, 'body-rejected', { route, client, reason: lengthProblem })
    return bodyRejection(lengthProblem)
  }
  const token = readFormToken(request.headers.get(FORM_TOKEN_HEADER), purpose)
  if (typeof token === 'string') {
    logSecurityEvent(payload, 'form-token-rejected', { route, client, reason: token })
    return 'renew-token'
  }
  if (purpose === 'login') return { payload, client, token, route }
  try {
    if (await isSubmissionAllowed(payload, purpose, client))
      return { payload, client, token, route }
    logSecurityEvent(payload, 'rate-limited', { route, client, rule: `submit:${purpose}` })
    return 'too-many-requests'
  } catch (error) {
    return unavailable(payload, error, route, client)
  }
}

function unavailable(payload: Payload, error: unknown, route: string, client: string) {
  if (!(error instanceof ProtectionUnavailableError)) throw error
  logSecurityEvent(payload, 'protection-unavailable', { route, client })
  return 'unavailable' as const
}

function claimer({ payload, client, token, route }: Screened) {
  return async (requestKey: string | null = null): Promise<FormRejection | null> => {
    try {
      if (await claimFormToken(payload, token.id, requestKey, token.expiresAt)) return null
      logSecurityEvent(payload, 'form-token-replayed', { route, client })
      return 'renew-token'
    } catch (error) {
      return unavailable(payload, error, route, client)
    }
  }
}

function isTrapFilled(value: unknown): boolean {
  return typeof value === 'string' ? value.length > 0 : value !== undefined && value !== null
}

async function read<Body>(
  request: Request,
  screened: Screened,
  limits: { maxBytes: number; deadlineMs: number },
  parse: (bytes: Uint8Array) => Promise<Body | null>,
  trap: (body: Body) => unknown,
): Promise<Accepted<Body> | FormRejection> {
  const { payload, client, route } = screened
  const bytes = await readBoundedBody(request, limits.maxBytes, limits.deadlineMs)
  if (!(bytes instanceof Uint8Array)) {
    logSecurityEvent(payload, 'body-rejected', { route, client, reason: bytes })
    return bodyRejection(bytes)
  }
  const body = await parse(bytes)
  if (body === null) return 'invalid-form'
  if (isTrapFilled(trap(body))) {
    logSecurityEvent(payload, 'honeypot-filled', { route, client })
    return 'invalid-form'
  }
  return { payload, client, body, claim: claimer(screened) }
}

export async function acceptJson(
  request: Request,
  purpose: FormPurpose,
): Promise<Accepted<Record<string, unknown>> | FormRejection> {
  const screened = await screenSubmission(request, purpose, BODY_LIMITS.json)
  if (typeof screened === 'string') return screened
  return read(
    request,
    screened,
    { maxBytes: BODY_LIMITS.json, deadlineMs: 15_000 },
    async (bytes) => {
      const value = parseJsonBody(bytes)
      return value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Record<string, unknown>)
        : null
    },
    (body) => body.website,
  )
}

export function readFormSubmission(
  request: Request,
  screened: Screened,
): Promise<Accepted<FormData> | FormRejection> {
  return read(
    request,
    screened,
    { maxBytes: BODY_LIMITS.quote, deadlineMs: 5 * 60_000 },
    (bytes) => parseFormBody(bytes, request.headers.get('content-type')),
    (form) => form.get('website'),
  )
}
