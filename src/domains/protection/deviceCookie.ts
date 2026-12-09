import { randomBytes } from 'node:crypto'
import { env } from '@/config/env'
import { hasValidSignature, pseudonym, sign } from './secrets'

const VERSION = 'v1'
const SIGNING_PURPOSE = 'device-cookie'
const LIFETIME_SECONDS = 180 * 24 * 60 * 60
const MAX_COOKIE_LENGTH = 200

export function deviceCookieName(collection: string): string {
  return `printhub-device-${collection}`
}

function accountMark(collection: string, email: string): string {
  return pseudonym('device-account', `${collection}\n${email}`).slice(0, 16)
}

export function issueDeviceCookie(collection: string, email: string, now = Date.now()): string {
  const id = randomBytes(12).toString('base64url')
  const body = [VERSION, id, accountMark(collection, email), now.toString(36)].join('.')
  const attributes = [
    `${deviceCookieName(collection)}=${body}.${sign(SIGNING_PURPOSE, body)}`,
    'Path=/',
    `Max-Age=${LIFETIME_SECONDS}`,
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (env.SECURE_COOKIES) attributes.push('Secure')
  return attributes.join('; ')
}

function readCookie(header: string | null, name: string): string | null {
  for (const part of header?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return value.join('=')
  }
  return null
}

export function knownDevice(
  cookieHeader: string | null,
  collection: string,
  email: string,
  now = Date.now(),
): string | null {
  const value = readCookie(cookieHeader, deviceCookieName(collection))
  if (!value || value.length > MAX_COOKIE_LENGTH) return null
  const [version, id = '', account, issued = '', signature = '', ...rest] = value.split('.')
  if (rest.length > 0 || !id) return null
  const body = [version, id, account, issued].join('.')
  if (!hasValidSignature(SIGNING_PURPOSE, body, signature)) return null
  if (version !== VERSION || account !== accountMark(collection, email)) return null
  const age = now - parseInt(issued, 36)
  return age >= 0 && age <= LIFETIME_SECONDS * 1000 ? id : null
}
