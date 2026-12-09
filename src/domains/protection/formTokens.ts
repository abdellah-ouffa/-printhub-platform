import { randomBytes } from 'node:crypto'
import { FORM_TOKEN_MAX_AGE_MS, FORM_TOKEN_MIN_AGE_MS, type FormPurpose } from './formTokenProtocol'
import { hasValidSignature, pseudonym, sign } from './secrets'

export {
  FORM_TOKEN_HEADER,
  FORM_TOKEN_RENEW_HEADER,
  isFormPurpose,
  type FormPurpose,
} from './formTokenProtocol'

const VERSION = 'v1'
const MAX_TOKEN_LENGTH = 160
const SIGNING_PURPOSE = 'form-token'

export type FormToken = { id: string; expiresAt: Date }
export type FormTokenProblem = 'missing' | 'invalid' | 'early' | 'expired'

export function issueFormToken(purpose: FormPurpose, now = Date.now()): string {
  const body = [VERSION, purpose, now.toString(36), randomBytes(18).toString('base64url')].join('.')
  return `${body}.${sign(SIGNING_PURPOSE, body)}`
}

export function readFormToken(
  token: string | null,
  purpose: FormPurpose,
  now = Date.now(),
): FormToken | FormTokenProblem {
  if (!token) return 'missing'
  if (token.length > MAX_TOKEN_LENGTH) return 'invalid'
  const [version, tokenPurpose, issued = '', nonce = '', signature = '', ...rest] = token.split('.')
  if (rest.length > 0) return 'invalid'
  const body = [version, tokenPurpose, issued, nonce].join('.')
  if (!hasValidSignature(SIGNING_PURPOSE, body, signature)) return 'invalid'
  if (version !== VERSION || tokenPurpose !== purpose || !nonce) return 'invalid'
  const issuedAt = parseInt(issued, 36)
  if (!Number.isSafeInteger(issuedAt)) return 'invalid'
  if (now - issuedAt < FORM_TOKEN_MIN_AGE_MS) return 'early'
  if (now - issuedAt > FORM_TOKEN_MAX_AGE_MS) return 'expired'
  return {
    id: pseudonym('form-token', nonce),
    expiresAt: new Date(issuedAt + FORM_TOKEN_MAX_AGE_MS),
  }
}
