import type { SendMailOptions } from 'nodemailer'
import { isPlainAddress, MAX_RECIPIENTS, normalizeAddress } from './addresses'
import type { ActiveMailSettings } from './mailSettings'

export type OutgoingMessage = {
  to: string[]
  subject: string
  text: string
  html: string
  messageId?: string
  headers?: Record<string, string>
}

export type BlockReason =
  'no-recipient' | 'invalid-recipient' | 'not-allowlisted' | 'unsafe-header' | 'unsupported-option'

export type GuardedMessage =
  { ok: true; mail: SendMailOptions; recipients: string[] } | { ok: false; reason: BlockReason }

const MAX_SUBJECT_LENGTH = 200
const PERMITTED_HEADERS = new Set(['Auto-Submitted', 'X-PrintHub-Event'])
const PAYLOAD_KEYS = new Set(['to', 'subject', 'text', 'html', 'from'])
const MESSAGE_ID = /^<[A-Za-z0-9._-]{1,120}@[A-Za-z0-9.-]{1,120}>$/

export function hasControlCharacter(value: string): boolean {
  return [...value].some((character) => {
    const code = character.codePointAt(0) ?? 0
    return code < 0x20 || code === 0x7f || code === 0x2028 || code === 0x2029
  })
}

const safeHeaderValue = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 300 && !hasControlCharacter(value)

function recipientsOf(
  to: unknown,
  allowlist: string[],
): { ok: true; recipients: string[] } | { ok: false; reason: BlockReason } {
  const entries = Array.isArray(to) ? to : [to]
  if (entries.length === 0 || entries.length > MAX_RECIPIENTS) {
    return { ok: false, reason: 'no-recipient' }
  }
  const recipients: string[] = []
  for (const entry of entries) {
    if (typeof entry !== 'string') return { ok: false, reason: 'invalid-recipient' }
    const address = normalizeAddress(entry)
    if (!isPlainAddress(address)) return { ok: false, reason: 'invalid-recipient' }
    if (!allowlist.includes(address)) return { ok: false, reason: 'not-allowlisted' }
    if (!recipients.includes(address)) recipients.push(address)
  }
  return { ok: true, recipients }
}

function safeHeaders(headers: Record<string, string> | undefined): boolean {
  return Object.entries(headers ?? {}).every(
    ([name, value]) => PERMITTED_HEADERS.has(name) && safeHeaderValue(value),
  )
}

export function guardMessage(
  message: OutgoingMessage,
  settings: Pick<ActiveMailSettings, 'allowlist' | 'from' | 'replyTo'>,
): GuardedMessage {
  const routed = recipientsOf(message.to, settings.allowlist)
  if (!routed.ok) return routed
  const subjectSafe =
    safeHeaderValue(message.subject) && message.subject.length <= MAX_SUBJECT_LENGTH
  const idSafe = message.messageId === undefined || MESSAGE_ID.test(message.messageId)
  if (!subjectSafe || !idSafe || !safeHeaders(message.headers)) {
    return { ok: false, reason: 'unsafe-header' }
  }
  const { recipients } = routed
  return {
    ok: true,
    recipients,
    mail: {
      from: { name: settings.from.name, address: settings.from.address },
      to: recipients,
      ...(settings.replyTo ? { replyTo: settings.replyTo } : {}),
      subject: message.subject,
      text: String(message.text),
      html: String(message.html),
      ...(message.messageId ? { messageId: message.messageId } : {}),
      headers: { ...message.headers },
      envelope: { from: settings.from.address, to: recipients },
      attachments: [],
      disableFileAccess: true,
      disableUrlAccess: true,
    },
  }
}

export function acceptPayloadMessage(
  raw: unknown,
): { ok: true; message: OutgoingMessage } | { ok: false; reason: BlockReason } {
  if (!raw || typeof raw !== 'object') return { ok: false, reason: 'unsupported-option' }
  const fields = raw as Record<string, unknown>
  const supplied = Object.keys(fields).filter((key) => fields[key] !== undefined)
  if (supplied.some((key) => !PAYLOAD_KEYS.has(key))) {
    return { ok: false, reason: 'unsupported-option' }
  }
  return {
    ok: true,
    message: {
      to: (Array.isArray(fields.to) ? fields.to : [fields.to]) as string[],
      subject: typeof fields.subject === 'string' ? fields.subject : '',
      text: typeof fields.text === 'string' ? fields.text : '',
      html: typeof fields.html === 'string' ? fields.html : '',
    },
  }
}
