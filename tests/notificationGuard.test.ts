import { describe, expect, it, vi } from 'vitest'
import { parseRecipientList } from '@/domains/notifications/addresses'
import { createMailGate } from '@/domains/notifications/mailGate'
import { readMailSettings, type ActiveMailSettings } from '@/domains/notifications/mailSettings'
import { acceptPayloadMessage, guardMessage } from '@/domains/notifications/messageGuard'
import { accountTransport } from '@/domains/notifications/payloadEmail'
import { SMTP_TIMEOUTS, transportOptions } from '@/domains/notifications/smtpTransport'

const SMTP = {
  EMAIL_MODE: 'smtp',
  EMAIL_SMTP_HOST: 'mail.example.test',
  EMAIL_SMTP_USER: 'alerts@example.test',
  EMAIL_SMTP_PASSWORD: 'dummy-password-value',
  EMAIL_FROM_ADDRESS: 'alerts@example.test',
  EMAIL_ALLOWED_RECIPIENTS: 'team@example.test',
  SERVER_URL: 'https://shop.example.test',
  NODE_ENV: 'production',
}

const active = readMailSettings(SMTP) as ActiveMailSettings
const message = {
  to: ['team@example.test'],
  subject: 'New quote request PH-1',
  text: 'Body',
  html: '<p>Body</p>',
}

describe('mail settings', () => {
  it('is disabled unless a mode is chosen', () => {
    expect(readMailSettings({})).toEqual({ mode: 'disabled' })
  })

  it('uses implicit TLS on port 465 with verified certificates', () => {
    expect(active.mode).toBe('smtp')
    expect(active.transport).toMatchObject({ port: 465, secure: true, requireTLS: false })
    const options = transportOptions(active.transport)
    expect(options.tls).toEqual({
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
      servername: 'mail.example.test',
    })
    expect(options).toMatchObject({
      ...SMTP_TIMEOUTS,
      logger: false,
      debug: false,
      disableFileAccess: true,
      disableUrlAccess: true,
      ignoreTLS: false,
    })
  })

  it('requires TLS upgrade on other SMTP ports', () => {
    const settings = readMailSettings({ ...SMTP, EMAIL_SMTP_PORT: '587' }) as ActiveMailSettings
    expect(settings.transport).toMatchObject({ secure: false, requireTLS: true })
    expect(transportOptions(settings.transport).ignoreTLS).toBe(false)
  })

  it('refuses partial SMTP configuration instead of sending', () => {
    const settings = readMailSettings({ ...SMTP, EMAIL_SMTP_PASSWORD: '' })
    expect(settings.mode).toBe('invalid')
    if (settings.mode === 'invalid') {
      expect(settings.problems.join(' ')).not.toContain('dummy-password-value')
    }
  })

  it('requires an explicit recipient allowlist', () => {
    expect(readMailSettings({ ...SMTP, EMAIL_ALLOWED_RECIPIENTS: '' }).mode).toBe('invalid')
  })

  it('requires https links outside local development', () => {
    expect(readMailSettings({ ...SMTP, SERVER_URL: 'http://shop.example.test' }).mode).toBe(
      'invalid',
    )
    expect(readMailSettings({ ...SMTP, SERVER_URL: 'http://localhost:3000' }).mode).toBe('invalid')
    expect(
      readMailSettings({ ...SMTP, SERVER_URL: 'http://localhost:3000', NODE_ENV: 'development' })
        .mode,
    ).toBe('smtp')
    expect(readMailSettings({ ...SMTP, SERVER_URL: 'javascript:alert(1)' }).mode).toBe('invalid')
  })

  it('only allows plain SMTP to an internal catcher', () => {
    const catcher = {
      EMAIL_MODE: 'catcher',
      EMAIL_FROM_ADDRESS: 'alerts@example.test',
      EMAIL_ALLOWED_RECIPIENTS: 'team@example.test',
      SERVER_URL: 'http://localhost:3000',
    }
    for (const host of ['mailpit', 'localhost', '127.0.0.1', '172.30.99.20']) {
      const settings = readMailSettings({ ...catcher, EMAIL_CATCHER_HOST: host })
      expect(settings.mode).toBe('catcher')
    }
    for (const host of ['smtp.gmail.com', '8.8.8.8', 'mail.printhub.ma']) {
      expect(readMailSettings({ ...catcher, EMAIL_CATCHER_HOST: host }).mode).toBe('invalid')
    }
  })
})

describe('recipient lists', () => {
  it('normalises, rejects duplicates, invalid addresses and long lists', () => {
    expect(parseRecipientList(' Team@Example.test \n other@example.test')).toEqual({
      addresses: ['team@example.test', 'other@example.test'],
      problems: [],
    })
    expect(parseRecipientList('a@example.test\nA@example.test').problems).toEqual(['duplicate'])
    expect(parseRecipientList('Name <a@example.test>').problems).toEqual(['invalid'])
    expect(parseRecipientList('a@example.test\r\nBcc: b@example.test').problems).toContain(
      'invalid',
    )
    const many = Array.from({ length: 6 }, (_, index) => `p${index}@example.test`).join('\n')
    expect(parseRecipientList(many).problems).toEqual(['too-many'])
  })
})

describe('message guard', () => {
  it('builds the envelope only from allowlisted recipients', () => {
    const guarded = guardMessage(message, active)
    expect(guarded.ok).toBe(true)
    if (!guarded.ok) return
    expect(guarded.mail.envelope).toEqual({
      from: 'alerts@example.test',
      to: ['team@example.test'],
    })
    expect(guarded.mail).toMatchObject({
      attachments: [],
      disableFileAccess: true,
      disableUrlAccess: true,
    })
    expect(guarded.mail).not.toHaveProperty('cc')
    expect(guarded.mail).not.toHaveProperty('bcc')
    expect(guarded.mail).not.toHaveProperty('raw')
  })

  it('blocks recipients outside the allowlist', () => {
    expect(guardMessage({ ...message, to: ['customer@example.test'] }, active)).toEqual({
      ok: false,
      reason: 'not-allowlisted',
    })
    expect(
      guardMessage({ ...message, to: ['team@example.test', 'customer@example.test'] }, active),
    ).toEqual({ ok: false, reason: 'not-allowlisted' })
    expect(
      guardMessage({ ...message, to: ['team@example.test\r\nBcc: x@y.test'] }, active),
    ).toEqual({ ok: false, reason: 'invalid-recipient' })
  })

  it('rejects header injection in the subject, message id and extra headers', () => {
    expect(guardMessage({ ...message, subject: 'Hi\r\nBcc: x@example.test' }, active)).toEqual({
      ok: false,
      reason: 'unsafe-header',
    })
    expect(guardMessage({ ...message, subject: 'Hi\u2028there' }, active).ok).toBe(false)
    expect(guardMessage({ ...message, messageId: '<a@b>\r\nBcc: x@y' }, active).ok).toBe(false)
    expect(guardMessage({ ...message, headers: { Bcc: 'x@example.test' } }, active).ok).toBe(false)
    expect(guardMessage({ ...message, headers: { 'X-PrintHub-Event': 'a\nb' } }, active).ok).toBe(
      false,
    )
  })

  it('refuses caller-supplied CC, BCC, envelope, raw and attachment options', () => {
    for (const extra of [
      { cc: 'x@example.test' },
      { bcc: 'x@example.test' },
      { envelope: { to: 'x@example.test' } },
      { raw: 'To: x@example.test\r\n\r\nHi' },
      { attachments: [{ path: '/etc/passwd' }] },
      { replyTo: 'x@example.test' },
    ]) {
      expect(acceptPayloadMessage({ ...message, ...extra })).toEqual({
        ok: false,
        reason: 'unsupported-option',
      })
    }
  })
})

describe('mail gate', () => {
  it('never reaches the transport when delivery is disabled or blocked', async () => {
    const transport = { sendMail: vi.fn() }
    const reserve = vi.fn(async () => ({ ok: true as const }))
    const disabled = createMailGate({ settings: { mode: 'disabled' }, transport, reserve })
    expect(await disabled(message, 'enquiry-alert')).toEqual({ status: 'disabled' })
    const gate = createMailGate({ settings: active, transport, reserve })
    expect(await gate({ ...message, to: ['x@example.test'] }, 'enquiry-alert')).toEqual({
      status: 'blocked',
      reason: 'not-allowlisted',
    })
    expect(await gate(message, 'account')).toEqual({
      status: 'blocked',
      reason: 'category-disabled',
    })
    expect(transport.sendMail).not.toHaveBeenCalled()
    expect(reserve).not.toHaveBeenCalled()
  })

  it('waits for quota without contacting the server', async () => {
    const transport = { sendMail: vi.fn() }
    const until = new Date('2026-12-16T11:00:00Z')
    const gate = createMailGate({
      settings: active,
      transport,
      reserve: async () => ({ ok: false, until }),
    })
    expect(await gate(message, 'enquiry-alert')).toEqual({ status: 'deferred', until })
    expect(transport.sendMail).not.toHaveBeenCalled()
  })

  it('stops before SMTP when the lease was lost', async () => {
    const transport = { sendMail: vi.fn() }
    const gate = createMailGate({
      settings: active,
      transport,
      reserve: async () => ({ ok: true }),
    })
    expect(await gate(message, 'enquiry-alert', async () => false)).toEqual({ status: 'abandoned' })
    expect(transport.sendMail).not.toHaveBeenCalled()
  })

  it('keeps raw SMTP errors and secrets out of the outcome', async () => {
    const error = Object.assign(new Error('535 auth failed for dummy-password-value'), {
      code: 'EAUTH',
      responseCode: 535,
      response: '535 5.7.8 dummy-password-value rejected',
    })
    const gate = createMailGate({
      settings: active,
      transport: { sendMail: async () => Promise.reject(error) },
      reserve: async () => ({ ok: true }),
    })
    const outcome = await gate(message, 'enquiry-alert')
    expect(outcome).toEqual({
      status: 'failed',
      failure: { transient: false, code: 'authentication' },
    })
    expect(JSON.stringify(outcome)).not.toContain('dummy-password-value')
  })
})

describe('Payload account mail', () => {
  it('is never sent, even with SMTP configured', async () => {
    const transport = accountTransport(active)
    const result = await transport.sendMail({
      to: 'team@example.test',
      subject: 'Reset your password',
      html: '<p>token</p>',
    })
    expect(result).toMatchObject({ accepted: [], outcome: 'blocked' })
  })
})
