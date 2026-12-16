import { normalizeAddress } from './addresses'

export type FailureCode =
  | 'connection'
  | 'timeout'
  | 'tls'
  | 'authentication'
  | 'recipient-rejected'
  | 'message-rejected'
  | 'temporary-refusal'
  | 'unconfirmed'
  | 'unknown'

export type Failure = { transient: boolean; code: FailureCode }
export type RecipientOutcome = { accepted: true } | { accepted: false; failure: Failure }

type SmtpError = { code?: unknown; responseCode?: unknown; recipient?: unknown }
type Delivered = { accepted?: unknown; rejected?: unknown; rejectedErrors?: unknown }

const CONNECTION_CODES = new Set([
  'ECONNECTION',
  'ESOCKET',
  'EDNS',
  'ECONNREFUSED',
  'ECONNRESET',
  'EPIPE',
  'ENOTFOUND',
  'EAI_AGAIN',
  'EHOSTUNREACH',
  'ENETUNREACH',
])
const AUTH_CODES = new Set(['EAUTH', 'ENOAUTH', 'EOAUTH2'])
const AUTH_REPLIES = new Set([530, 534, 535, 538])
const RECIPIENT_REPLIES = new Set([501, 550, 551, 553])
const TLS_CODES = /^(ETLS|ERR_TLS_|ERR_SSL_|CERT_|DEPTH_ZERO|SELF_SIGNED|UNABLE_TO_)/

function fromReply(responseCode: number): Failure {
  if (responseCode >= 400 && responseCode < 500) {
    return { transient: true, code: 'temporary-refusal' }
  }
  if (AUTH_REPLIES.has(responseCode)) return { transient: false, code: 'authentication' }
  if (RECIPIENT_REPLIES.has(responseCode)) return { transient: false, code: 'recipient-rejected' }
  return { transient: false, code: 'message-rejected' }
}

export function classifyFailure(error: unknown): Failure {
  const { code, responseCode } = (error ?? {}) as SmtpError
  if (typeof responseCode === 'number' && responseCode >= 400) return fromReply(responseCode)
  const name = typeof code === 'string' ? code : ''
  if (AUTH_CODES.has(name)) return { transient: false, code: 'authentication' }
  if (TLS_CODES.test(name)) return { transient: false, code: 'tls' }
  if (name === 'ETIMEDOUT') return { transient: true, code: 'timeout' }
  if (CONNECTION_CODES.has(name)) return { transient: true, code: 'connection' }
  if (name === 'EENVELOPE') return { transient: false, code: 'recipient-rejected' }
  return { transient: true, code: 'unknown' }
}

function addressesOf(list: unknown): string[] {
  if (!Array.isArray(list)) return []
  return list
    .map((entry) =>
      typeof entry === 'string'
        ? entry
        : typeof (entry as { address?: unknown })?.address === 'string'
          ? (entry as { address: string }).address
          : '',
    )
    .filter(Boolean)
    .map(normalizeAddress)
}

export function recipientOutcomes(
  delivered: unknown,
  recipients: string[],
): Map<string, RecipientOutcome> {
  const info = (delivered ?? {}) as Delivered
  const accepted = new Set(addressesOf(info.accepted))
  const rejected = new Set(addressesOf(info.rejected))
  const replies = new Map<string, number>()
  if (Array.isArray(info.rejectedErrors)) {
    for (const entry of info.rejectedErrors as SmtpError[]) {
      if (typeof entry?.recipient === 'string' && typeof entry.responseCode === 'number') {
        replies.set(normalizeAddress(entry.recipient), entry.responseCode)
      }
    }
  }
  const outcomes = new Map<string, RecipientOutcome>()
  for (const recipient of recipients) {
    const reply = replies.get(recipient)
    if (accepted.has(recipient) && !rejected.has(recipient)) {
      outcomes.set(recipient, { accepted: true })
    } else if (rejected.has(recipient) || reply !== undefined) {
      const failure =
        reply === undefined
          ? { transient: false, code: 'recipient-rejected' as const }
          : fromReply(reply)
      outcomes.set(recipient, { accepted: false, failure })
    } else {
      outcomes.set(recipient, {
        accepted: false,
        failure: { transient: false, code: 'unconfirmed' },
      })
    }
  }
  return outcomes
}
