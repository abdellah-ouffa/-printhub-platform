import { DEFAULT_LOCALE, isLocale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import {
  attemptCookie,
  authorizeUrl,
  googleSettings,
  startAttempt,
} from '@/domains/customers/google'

export function GET(request: Request): Response {
  const requested = new URL(request.url).searchParams.get('locale') ?? ''
  const locale = isLocale(requested) ? requested : DEFAULT_LOCALE
  const settings = googleSettings()
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  if (!settings) {
    headers.set('Location', sitePath(locale, 'account'))
    return new Response(null, { status: 303, headers })
  }
  const attempt = startAttempt(locale)
  headers.set('Location', authorizeUrl(settings, attempt))
  headers.append('Set-Cookie', attemptCookie(attempt))
  return new Response(null, { status: 303, headers })
}
