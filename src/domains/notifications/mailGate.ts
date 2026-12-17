import type { SendMailOptions } from 'nodemailer'
import type { Reservation } from './budget'
import type { MailSettings } from './mailSettings'
import { guardMessage, type BlockReason, type OutgoingMessage } from './messageGuard'
import {
  classifyFailure,
  recipientOutcomes,
  type Failure,
  type RecipientOutcome,
} from './smtpOutcome'

export type MailCategory = 'enquiry-alert' | 'account'
export const PERMITTED_CATEGORIES: ReadonlySet<MailCategory> = new Set(['enquiry-alert'])

export type SendOutcome =
  | { status: 'disabled' }
  | { status: 'blocked'; reason: BlockReason | 'category-disabled' }
  | { status: 'deferred'; until: Date }
  | { status: 'abandoned' }
  | { status: 'sent'; messageId: string | null; outcomes: Map<string, RecipientOutcome> }
  | { status: 'failed'; failure: Failure }

export type MailTransport = { sendMail: (mail: SendMailOptions) => Promise<unknown> }

type GateDependencies = {
  settings: MailSettings
  transport: MailTransport | null
  reserve: (count: number) => Promise<Reservation>
}

export type MailGate = (
  message: OutgoingMessage,
  category: MailCategory,
  beforeTransport?: () => Promise<boolean>,
) => Promise<SendOutcome>

export function createMailGate({ settings, transport, reserve }: GateDependencies): MailGate {
  return async (message, category, beforeTransport) => {
    if (settings.mode !== 'catcher' && settings.mode !== 'smtp') return { status: 'disabled' }
    if (!PERMITTED_CATEGORIES.has(category)) {
      return { status: 'blocked', reason: 'category-disabled' }
    }
    const guarded = guardMessage(message, settings)
    if (!guarded.ok) return { status: 'blocked', reason: guarded.reason }
    if (!transport) return { status: 'disabled' }
    const reservation = await reserve(guarded.recipients.length)
    if (!reservation.ok) return { status: 'deferred', until: reservation.until }
    if (beforeTransport && !(await beforeTransport())) return { status: 'abandoned' }
    let delivered: unknown
    try {
      delivered = await transport.sendMail(guarded.mail)
    } catch (error) {
      return { status: 'failed', failure: classifyFailure(error) }
    }
    const messageId = (delivered as { messageId?: unknown } | null)?.messageId
    return {
      status: 'sent',
      messageId: typeof messageId === 'string' ? messageId.slice(0, 200) : null,
      outcomes: recipientOutcomes(delivered, guarded.recipients),
    }
  }
}
