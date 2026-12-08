import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import { env } from '@/config/env'
import { LOCALES, type Locale } from '@/config/locales'

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com']
const ATTEMPT_SECONDS = 10 * 60

export const GOOGLE_COOKIE = 'printhub-google'

export type GoogleSettings = { clientId: string; clientSecret: string; redirectUri: string }
export type GoogleIdentity = { subject: string; email: string; name: string | null }

const attemptSchema = z.object({
  state: z.string().min(32),
  verifier: z.string().min(43),
  nonce: z.string().min(32),
  locale: z.enum(LOCALES),
})
export type GoogleAttempt = z.infer<typeof attemptSchema>

const claimsSchema = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  exp: z.number(),
  sub: z.string().min(1),
  email: z.email(),
  email_verified: z.literal(true),
  nonce: z.string(),
  name: z.string().optional(),
})

export const GOOGLE_SIGN_IN_SUSPENDED = true

export function googleSettings(): GoogleSettings | null {
  if (GOOGLE_SIGN_IN_SUSPENDED) return null
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return null
  return {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: new URL('/auth/google/callback', env.SERVER_URL).href,
  }
}

const randomToken = () => randomBytes(32).toString('base64url')

export function startAttempt(locale: Locale): GoogleAttempt {
  return { state: randomToken(), verifier: randomToken(), nonce: randomToken(), locale }
}

export function authorizeUrl(settings: GoogleSettings, attempt: GoogleAttempt): string {
  const url = new URL(AUTHORIZE_URL)
  url.search = new URLSearchParams({
    client_id: settings.clientId,
    redirect_uri: settings.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
    hl: attempt.locale,
  }).toString()
  return url.href
}

export function attemptCookie(attempt: GoogleAttempt | null): string {
  const value = attempt ? Buffer.from(JSON.stringify(attempt)).toString('base64url') : ''
  const lifetime = attempt ? ATTEMPT_SECONDS : 0
  const secure = env.SECURE_COOKIES ? '; Secure' : ''
  return `${GOOGLE_COOKIE}=${value}; Path=/auth/google; Max-Age=${lifetime}; HttpOnly; SameSite=Lax${secure}`
}

export function readAttempt(value: string | undefined): GoogleAttempt | null {
  if (!value) return null
  try {
    const parsed = attemptSchema.safeParse(JSON.parse(Buffer.from(value, 'base64url').toString()))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

function decodeClaims(idToken: string): unknown {
  const body = idToken.split('.')[1]
  if (!body) return null
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString())
  } catch {
    return null
  }
}

type Expectation = { clientId: string; nonce: string; now: number }

export function readIdentity(idToken: string, expected: Expectation): GoogleIdentity | null {
  const claims = claimsSchema.safeParse(decodeClaims(idToken))
  if (!claims.success) return null
  const { iss, aud, exp, sub, email, nonce, name } = claims.data
  const audiences = Array.isArray(aud) ? aud : [aud]
  const isValid =
    ISSUERS.includes(iss) &&
    audiences.includes(expected.clientId) &&
    exp * 1000 > expected.now &&
    nonce === expected.nonce
  return isValid ? { subject: sub, email: email.toLowerCase(), name: name?.trim() || null } : null
}

export async function exchangeCode(
  settings: GoogleSettings,
  code: string,
  verifier: string,
): Promise<string | null> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: settings.clientId,
      client_secret: settings.clientSecret,
      redirect_uri: settings.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null)
  if (!response?.ok) return null
  const body = (await response.json().catch(() => null)) as { id_token?: unknown } | null
  return typeof body?.id_token === 'string' ? body.id_token : null
}
