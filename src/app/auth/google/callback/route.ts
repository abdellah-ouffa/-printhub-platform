import config from '@payload-config'
import { cookies } from 'next/headers'
import { getPayload } from 'payload'
import { DEFAULT_LOCALE, type Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import { customerForGoogle } from '@/domains/customers/accounts'
import {
  attemptCookie,
  exchangeCode,
  GOOGLE_COOKIE,
  googleSettings,
  readAttempt,
  readIdentity,
} from '@/domains/customers/google'
import { startSession } from '@/domains/customers/session'

function backToAccount(locale: Locale, session: string | null): Response {
  const target = sitePath(locale, 'account')
  const headers = new Headers({
    'Cache-Control': 'no-store',
    Location: session ? `${target}?welcome=google` : `${target}?google=failed`,
  })
  headers.append('Set-Cookie', attemptCookie(null))
  if (session) headers.append('Set-Cookie', session)
  return new Response(null, { status: 303, headers })
}

async function sessionFor(request: Request, locale: Locale, verifier: string, nonce: string) {
  const settings = googleSettings()
  const code = new URL(request.url).searchParams.get('code')
  if (!settings || !code) return null
  const idToken = await exchangeCode(settings, code, verifier)
  const identity = idToken
    ? readIdentity(idToken, { clientId: settings.clientId, nonce, now: Date.now() })
    : null
  if (!identity) return null
  const payload = await getPayload({ config })
  return startSession(payload, await customerForGoogle(payload, identity, locale))
}

export async function GET(request: Request): Promise<Response> {
  const attempt = readAttempt((await cookies()).get(GOOGLE_COOKIE)?.value)
  const state = new URL(request.url).searchParams.get('state')
  if (!attempt || !state || state !== attempt.state) return backToAccount(DEFAULT_LOCALE, null)
  const session = await sessionFor(request, attempt.locale, attempt.verifier, attempt.nonce).catch(
    () => null,
  )
  return backToAccount(attempt.locale, session)
}
