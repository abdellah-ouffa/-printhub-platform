import type { Locale } from '@/config/locales'
import { ALERT_COPY } from './alertCopy'
import { htmlDocument } from './alertHtml'
import { cleanText, fill, isolated, receivedText, rowsOf, type AlertContent } from './alertRows'

export type { AlertContent } from './alertRows'
export { cleanText } from './alertRows'
export type RenderedAlert = { subject: string; preheader: string; html: string; text: string }

export function adminLink(origin: string, id: number): string {
  const url = new URL(origin)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) {
    throw new Error('unsafe-admin-origin')
  }
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('unsafe-enquiry-id')
  return `${url.origin}/admin/collections/quote-requests/${id}`
}

function textDocument(
  content: AlertContent,
  locale: Locale,
  rendered: { preheader: string; link: string },
): string {
  const copy = ALERT_COPY[locale]
  const rows = rowsOf(content, locale, copy).map((row) => `${row.label}: ${isolated(row)}`)
  return [
    copy.heading[content.kind],
    '',
    copy.intro,
    '',
    ...rows,
    '',
    `${copy.action}: ${rendered.link}`,
    copy.actionHint,
    '',
    '--',
    copy.footer,
    '',
  ].join('\n')
}

export function renderAlert(
  content: AlertContent,
  locale: Locale,
  brand: { origin: string; logo: string | null },
): RenderedAlert {
  const copy = ALERT_COPY[locale]
  const reference = cleanText(content.reference, 40)
  const subject = fill(copy.subject[content.kind], { reference })
  const preheader = fill(copy.preheader, { date: receivedText(content.receivedAt, locale, copy) })
  const link = adminLink(brand.origin, content.id)
  const safe = { ...content, reference }
  return {
    subject,
    preheader,
    html: htmlDocument(safe, locale, { subject, preheader, link, logo: brand.logo }),
    text: textDocument(safe, locale, { preheader, link }),
  }
}
