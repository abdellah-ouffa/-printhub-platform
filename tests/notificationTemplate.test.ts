import { describe, expect, it } from 'vitest'
import { adminLink, renderAlert, type AlertContent } from '@/domains/notifications/alertTemplate'
import { classifyFailure, recipientOutcomes } from '@/domains/notifications/smtpOutcome'
import { backoffSeconds, MAX_ATTEMPTS } from '@/domains/notifications/worker'

const ORIGIN = 'https://shop.example.test'
const BRAND = { origin: ORIGIN, logo: `${ORIGIN}/brand/printhub-logo-email.png` }

const content: AlertContent = {
  id: 42,
  reference: 'PH-20261216-ABCD',
  kind: 'quote',
  receivedAt: '2026-12-16T23:30:00.000Z',
  name: '<script>alert(1)</script>\r\nBcc: x@example.test',
  customerLocale: 'ar',
  service: 'Impression grand format',
  category: 'Bâches',
  quantity: 250,
  dimensions: '<img src=x onerror=alert(1)> 3 × 2 m',
  deadline: 'specific',
  preferredDate: '2027-01-05',
  files: 2,
}

const visible = (html: string) =>
  html
    .replace(/<style>[\s\S]*?<\/style>/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')

describe('enquiry alert template', () => {
  it('escapes customer text and keeps it out of headers', () => {
    const alert = renderAlert(content, 'fr', BRAND)
    expect(alert.html).not.toContain('<script>')
    expect(alert.html).not.toContain('<img src=x')
    expect(alert.html).toContain('&lt;script&gt;')
    expect(alert.subject).toBe('Nouvelle demande de devis PH-20261216-ABCD')
    expect(alert.subject).not.toMatch(/[\r\n]/)
    expect(alert.text).not.toMatch(/\r|Bcc: x@example.test\n/)
  })

  it('contains no scripts, tracking, external fonts or attachments', () => {
    const { html } = renderAlert(content, 'en', BRAND)
    expect(html).not.toMatch(/<script|@import|@font-face|fonts\.googleapis|<link /i)
    const sources = [...html.matchAll(/src="([^"]+)"/g)].map((match) => match[1])
    expect(sources).toEqual([BRAND.logo])
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1])
    expect(links).toEqual([`${ORIGIN}/admin/collections/quote-requests/42`])
    expect(html).toMatch(/<img [^>]*width="150" height="50" alt="PrintHub"/)
  })

  it('shows the same facts in the HTML and plain-text parts', () => {
    for (const locale of ['fr', 'en', 'ar'] as const) {
      const alert = renderAlert(content, locale, BRAND)
      const html = visible(alert.html)
      const lines = alert.text.split('\n').filter((line) => line.includes(': '))
      expect(lines.length).toBeGreaterThanOrEqual(10)
      for (const line of lines) {
        const value = line.slice(line.indexOf(': ') + 2)
        expect(html).toContain(value.startsWith('http') ? value : value.trim())
      }
      expect(alert.text).toContain(`${ORIGIN}/admin/collections/quote-requests/42`)
    }
  })

  it('states the Casablanca time zone and keeps the requested date date-only', () => {
    const alert = renderAlert({ ...content, receivedAt: '2026-07-15T23:30:00.000Z' }, 'en', BRAND)
    expect(alert.text).toContain('Thursday, 16 July 2026 at 00:30')
    expect(alert.text).toContain('Morocco time (Africa/Casablanca)')
    expect(alert.text).toContain('Preferred date: 5 January 2027')
  })

  it('renders Arabic right to left with isolated references', () => {
    const alert = renderAlert(content, 'ar', BRAND)
    expect(alert.html).toContain('<html lang="ar" dir="rtl">')
    expect(alert.html).toContain('text-align:right')
    expect(alert.text).toContain('\u2066PH-20261216-ABCD\u2069')
    expect(alert.subject).toBe('طلب عرض سعر جديد PH-20261216-ABCD')
  })

  it('removes bidi overrides supplied by customers', () => {
    const alert = renderAlert({ ...content, name: 'evil\u202eexe.pdf' }, 'en', BRAND)
    expect(alert.text).not.toContain('\u202e')
    expect(alert.html).not.toContain('\u202e')
  })

  it('falls back to a live wordmark when the logo is unavailable', () => {
    const { html } = renderAlert(content, 'fr', { origin: ORIGIN, logo: null })
    expect(html).not.toContain('<img')
    expect(html).toMatch(/<span[^>]*>PrintHub<\/span>/)
  })

  it('omits quote-only facts from contact messages', () => {
    const contact = {
      ...content,
      kind: 'contact' as const,
      category: null,
      quantity: null,
      dimensions: null,
      deadline: null,
      preferredDate: null,
      files: 0,
    }
    const alert = renderAlert(contact, 'en', BRAND)
    expect(alert.subject).toBe('New contact message PH-20261216-ABCD')
    expect(alert.text).not.toMatch(/Quantity|Dimensions|Preferred date|Attached files/)
  })

  it('refuses unsafe admin origins', () => {
    expect(() => adminLink('http://shop.example.test', 1)).toThrow('unsafe-admin-origin')
    expect(() => adminLink('javascript:alert(1)', 1)).toThrow()
    expect(() => adminLink(ORIGIN, 0)).toThrow('unsafe-enquiry-id')
    expect(adminLink('http://localhost:3100', 7)).toBe(
      'http://localhost:3100/admin/collections/quote-requests/7',
    )
  })
})

describe('SMTP results', () => {
  it('only marks recipients the server accepted', () => {
    const outcomes = recipientOutcomes(
      {
        accepted: ['a@example.test'],
        rejected: ['b@example.test'],
        rejectedErrors: [{ recipient: 'b@example.test', responseCode: 550 }],
      },
      ['a@example.test', 'b@example.test', 'c@example.test'],
    )
    expect(outcomes.get('a@example.test')).toEqual({ accepted: true })
    expect(outcomes.get('b@example.test')).toEqual({
      accepted: false,
      failure: { transient: false, code: 'recipient-rejected' },
    })
    expect(outcomes.get('c@example.test')).toEqual({
      accepted: false,
      failure: { transient: false, code: 'unconfirmed' },
    })
  })

  it('does not treat an empty response as success', () => {
    for (const response of [undefined, null, {}, { accepted: [] }, { messageId: '<x@y>' }]) {
      expect(recipientOutcomes(response, ['a@example.test']).get('a@example.test')).toEqual({
        accepted: false,
        failure: { transient: false, code: 'unconfirmed' },
      })
    }
  })

  it('treats temporary recipient refusals as transient', () => {
    const outcomes = recipientOutcomes(
      {
        accepted: [],
        rejected: ['a@example.test'],
        rejectedErrors: [{ recipient: 'A@example.test', responseCode: 452 }],
      },
      ['a@example.test'],
    )
    expect(outcomes.get('a@example.test')).toEqual({
      accepted: false,
      failure: { transient: true, code: 'temporary-refusal' },
    })
  })

  it('separates transient failures from permanent ones', () => {
    expect(classifyFailure({ code: 'ETIMEDOUT' })).toEqual({ transient: true, code: 'timeout' })
    expect(classifyFailure({ code: 'ECONNECTION' })).toEqual({
      transient: true,
      code: 'connection',
    })
    expect(classifyFailure({ code: 'EDNS' })).toEqual({ transient: true, code: 'connection' })
    expect(classifyFailure({ responseCode: 421 })).toEqual({
      transient: true,
      code: 'temporary-refusal',
    })
    expect(classifyFailure({ code: 'EAUTH', responseCode: 535 })).toEqual({
      transient: false,
      code: 'authentication',
    })
    expect(classifyFailure({ code: 'EENVELOPE', responseCode: 553 })).toEqual({
      transient: false,
      code: 'recipient-rejected',
    })
    expect(classifyFailure({ code: 'ETLS' })).toEqual({ transient: false, code: 'tls' })
    expect(classifyFailure({ code: 'CERT_HAS_EXPIRED' })).toEqual({ transient: false, code: 'tls' })
    expect(classifyFailure(new Error('boom'))).toEqual({ transient: true, code: 'unknown' })
  })

  it('backs off exponentially with bounded jitter', () => {
    expect(backoffSeconds(1, () => 0.5)).toBe(60)
    expect(backoffSeconds(3, () => 0.5)).toBe(240)
    expect(backoffSeconds(20, () => 1)).toBe(4320)
    expect(backoffSeconds(1, () => 0)).toBe(48)
    expect(MAX_ATTEMPTS).toBeLessThanOrEqual(6)
  })
})
