import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import type { Transporter } from 'nodemailer'
import type { EmailAdapter } from 'payload'
import { createMailGate, type SendOutcome } from './mailGate'
import { mailSettings, type MailSettings } from './mailSettings'
import { acceptPayloadMessage } from './messageGuard'

const PLACEHOLDER_SENDER = 'no-reply@printhub.test'

export function accountTransport(settings: MailSettings) {
  const send = createMailGate({
    settings,
    transport: null,
    reserve: async () => ({ ok: false, until: new Date(8.64e15) }),
  })
  return {
    sendMail: async (raw: unknown) => {
      const accepted = acceptPayloadMessage(raw)
      const outcome: SendOutcome = accepted.ok
        ? await send(accepted.message, 'account')
        : { status: 'blocked', reason: accepted.reason }
      return { accepted: [], rejected: [], messageId: null, outcome: outcome.status }
    },
  }
}

export async function payloadEmail(): Promise<EmailAdapter> {
  const settings = mailSettings()
  const active = settings.mode === 'catcher' || settings.mode === 'smtp'
  const official = await nodemailerAdapter({
    defaultFromAddress: active ? settings.from.address : PLACEHOLDER_SENDER,
    defaultFromName: active ? settings.from.name : 'PrintHub',
    transport: accountTransport(settings) as unknown as Transporter,
    skipVerify: true,
  })
  return (args) => {
    const adapter = official(args)
    return {
      ...adapter,
      sendEmail: async (message) => {
        const result = await adapter.sendEmail(message)
        const outcome = (result as { outcome?: unknown } | undefined)?.outcome
        args.payload.logger.warn({ email: 'account-mail-not-sent', outcome })
        return result
      },
    }
  }
}
