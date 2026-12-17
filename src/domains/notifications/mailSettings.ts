import { isIP } from 'node:net'
import { isPlainAddress, normalizeAddress, parseRecipientList } from './addresses'

const MAX_ALLOWED_RECIPIENTS = 20
const HOUR = 3600
const DAY = 24 * HOUR

export type MailLimit = { windowSeconds: number; limit: number }
export type TransportSettings = {
  host: string
  port: number
  secure: boolean
  requireTLS: boolean
  user: string | null
  password: string | null
}
export type ActiveMailSettings = {
  mode: 'catcher' | 'smtp'
  transport: TransportSettings
  from: { address: string; name: string }
  replyTo: string | null
  allowlist: string[]
  limits: MailLimit[]
  origin: string
}
export type MailSettings =
  { mode: 'disabled' } | { mode: 'invalid'; problems: string[] } | ActiveMailSettings

type Source = Record<string, string | undefined>

const text = (source: Source, name: string) => source[name]?.trim() || null

function wholeNumber(source: Source, name: string, fallback: number, problems: string[]) {
  const value = text(source, name)
  if (value === null) return fallback
  const parsed = Number(value)
  if (Number.isSafeInteger(parsed) && parsed >= 0 && parsed <= 100_000) return parsed
  problems.push(`${name} must be a whole number`)
  return fallback
}

function isLoopback(host: string): boolean {
  const bare = host.replace(/^\[|\]$/g, '')
  return bare === 'localhost' || bare === '::1' || /^127\.\d+\.\d+\.\d+$/.test(bare)
}

export function isInternalHost(host: string): boolean {
  if (isLoopback(host)) return true
  if (isIP(host) === 4) {
    const [a = 0, b = 0] = host.split('.').map(Number)
    return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)
  }
  return /^[a-z0-9][a-z0-9-]{0,62}$/i.test(host)
}

function trustedOrigin(source: Source, mode: 'catcher' | 'smtp', problems: string[]): string {
  const raw = text(source, 'SERVER_URL')
  let url: URL | null = null
  try {
    url = raw ? new URL(raw) : null
  } catch {
    url = null
  }
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
    problems.push('SERVER_URL must be an absolute http(s) address')
    return ''
  }
  if (url.protocol === 'http:') {
    const development = source.NODE_ENV !== 'production' || mode === 'catcher'
    if (!isLoopback(url.hostname) || !development) {
      problems.push('SERVER_URL must use https outside local development')
    }
  }
  return url.origin
}

function transportFor(source: Source, mode: 'catcher' | 'smtp', problems: string[]) {
  if (mode === 'catcher') {
    const host = text(source, 'EMAIL_CATCHER_HOST')
    if (!host || !isInternalHost(host)) problems.push('EMAIL_CATCHER_HOST must be an internal host')
    const port = wholeNumber(source, 'EMAIL_CATCHER_PORT', 1025, problems)
    return { host: host ?? '', port, secure: false, requireTLS: false, user: null, password: null }
  }
  const host = text(source, 'EMAIL_SMTP_HOST')
  const user = text(source, 'EMAIL_SMTP_USER')
  const password = source.EMAIL_SMTP_PASSWORD || null
  if (!host) problems.push('EMAIL_SMTP_HOST is required')
  if (!user || !password) problems.push('EMAIL_SMTP_USER and EMAIL_SMTP_PASSWORD are required')
  const port = wholeNumber(source, 'EMAIL_SMTP_PORT', 465, problems)
  const secure = port === 465
  return { host: host ?? '', port, secure, requireTLS: !secure, user, password }
}

function addressesFor(source: Source, problems: string[]) {
  const address = normalizeAddress(text(source, 'EMAIL_FROM_ADDRESS') ?? '')
  if (!isPlainAddress(address)) problems.push('EMAIL_FROM_ADDRESS must be a plain address')
  const name = (text(source, 'EMAIL_FROM_NAME') ?? 'PrintHub').replace(/[^\p{L}\p{N} .-]/gu, '')
  const replyTo = text(source, 'EMAIL_REPLY_TO')
  const reply = replyTo === null ? null : normalizeAddress(replyTo)
  if (reply !== null && !isPlainAddress(reply))
    problems.push('EMAIL_REPLY_TO must be a plain address')
  const allowed = parseRecipientList(
    text(source, 'EMAIL_ALLOWED_RECIPIENTS') ?? '',
    MAX_ALLOWED_RECIPIENTS,
  )
  if (allowed.problems.length || allowed.addresses.length === 0) {
    problems.push('EMAIL_ALLOWED_RECIPIENTS must list the permitted destinations')
  }
  return {
    from: { address, name: name || 'PrintHub' },
    replyTo: reply,
    allowlist: allowed.addresses,
  }
}

export function readMailSettings(source: Source): MailSettings {
  const mode = text(source, 'EMAIL_MODE') ?? 'disabled'
  if (mode === 'disabled') return { mode: 'disabled' }
  if (mode !== 'catcher' && mode !== 'smtp') {
    return { mode: 'invalid', problems: ['EMAIL_MODE must be disabled, catcher or smtp'] }
  }
  const problems: string[] = []
  const transport = transportFor(source, mode, problems)
  const { from, replyTo, allowlist } = addressesFor(source, problems)
  const limits = [
    { windowSeconds: HOUR, limit: wholeNumber(source, 'EMAIL_HOURLY_LIMIT', 8, problems) },
    { windowSeconds: DAY, limit: wholeNumber(source, 'EMAIL_DAILY_LIMIT', 60, problems) },
  ]
  const origin = trustedOrigin(source, mode, problems)
  if (problems.length) return { mode: 'invalid', problems }
  return { mode, transport, from, replyTo, allowlist, limits, origin }
}

let cached: MailSettings | null = null

export function mailSettings(): MailSettings {
  cached ??= readMailSettings(process.env)
  return cached
}
