import { WORKSPACE_COPY } from '@/components/admin/enquiry/copy'
import {
  BUSINESS_TIME_ZONE,
  CALENDAR_LOCALES,
  CALENDAR_OPTIONS,
  directionOf,
  LOCALE_NAMES,
  type Locale,
} from '@/config/locales'
import type { DEADLINES } from '@/domains/enquiries/quoteSchema'
import { ALERT_COPY, type AlertCopy } from './alertCopy'
import { hasControlCharacter } from './messageGuard'

export type AlertContent = {
  id: number
  reference: string
  kind: 'contact' | 'quote'
  receivedAt: string
  name: string
  customerLocale: Locale | null
  service: string | null
  category: string | null
  quantity: number | null
  dimensions: string | null
  deadline: (typeof DEADLINES)[number] | null
  preferredDate: string | null
  files: number
}

export type RenderedAlert = { subject: string; preheader: string; html: string; text: string }
type Row = { label: string; value: string; isolate: 'ltr' | 'auto' | null }

const COLORS = {
  paper: '#f3e7dd',
  card: '#fbf6f1',
  ink: '#1b1714',
  muted: '#655a51',
  line: '#d9cabd',
  accent: '#9e1277',
  cyan: '#1f9fd8',
  magenta: '#d6198f',
  yellow: '#f2c200',
}
const FONT = `'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', Arial, Tahoma, sans-serif`
const SERIF = `Georgia, 'Times New Roman', serif`
const LTR_ISOLATE = ['\u2066', '\u2069']
const AUTO_ISOLATE = ['\u2068', '\u2069']

export const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ??
      character,
  )

export function cleanText(value: string, max: number): string {
  const single = [...value]
    .map((character) => (hasControlCharacter(character) ? ' ' : character))
    .join('')
    .replace(/[\u2066-\u2069\u202a-\u202e]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return single.length > max ? `${single.slice(0, max - 1)}…` : single
}

export function adminLink(origin: string, id: number): string {
  const url = new URL(origin)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) {
    throw new Error('unsafe-admin-origin')
  }
  if (!Number.isSafeInteger(id) || id < 1) throw new Error('unsafe-enquiry-id')
  return `${url.origin}/admin/collections/quote-requests/${id}`
}

const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)

function receivedText(value: string, locale: Locale, copy: AlertCopy): string {
  const formatted = new Intl.DateTimeFormat(CALENDAR_LOCALES[locale], {
    ...CALENDAR_OPTIONS,
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(value))
  return `${formatted} · ${copy.timeZone}`
}

function calendarDate(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(CALENDAR_LOCALES[locale], {
    ...CALENDAR_OPTIONS,
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`))
}

function deadlineRow(content: AlertContent, locale: Locale, copy: AlertCopy): Row | null {
  if (content.preferredDate) {
    return {
      label: copy.preferredDate,
      value: calendarDate(content.preferredDate, locale),
      isolate: null,
    }
  }
  if (!content.deadline) return null
  return {
    label: copy.deadline,
    value: WORKSPACE_COPY[locale].deadlines[content.deadline],
    isolate: null,
  }
}

function rowsOf(content: AlertContent, locale: Locale, copy: AlertCopy): Row[] {
  const number = new Intl.NumberFormat(CALENDAR_LOCALES[locale], {
    numberingSystem: CALENDAR_OPTIONS.numberingSystem,
    useGrouping: false,
  })
  const rows: (Row | null)[] = [
    { label: copy.reference, value: content.reference, isolate: 'ltr' },
    { label: copy.received, value: receivedText(content.receivedAt, locale, copy), isolate: null },
    { label: copy.customer, value: cleanText(content.name, 120), isolate: 'auto' },
    content.customerLocale
      ? { label: copy.language, value: LOCALE_NAMES[content.customerLocale].full, isolate: null }
      : null,
    content.service ? { label: copy.service, value: content.service, isolate: 'auto' } : null,
    content.category ? { label: copy.category, value: content.category, isolate: 'auto' } : null,
    content.quantity !== null
      ? { label: copy.quantity, value: number.format(content.quantity), isolate: 'ltr' }
      : null,
    content.dimensions
      ? { label: copy.dimensions, value: cleanText(content.dimensions, 160), isolate: 'auto' }
      : null,
    deadlineRow(content, locale, copy),
    content.files > 0
      ? { label: copy.files, value: number.format(content.files), isolate: 'ltr' }
      : null,
  ]
  return rows.filter((row): row is Row => row !== null)
}

function isolated(row: Row): string {
  if (row.isolate === 'ltr') return `${LTR_ISOLATE[0]}${row.value}${LTR_ISOLATE[1]}`
  if (row.isolate === 'auto') return `${AUTO_ISOLATE[0]}${row.value}${AUTO_ISOLATE[1]}`
  return row.value
}

function htmlRow(row: Row, align: string): string {
  const direction =
    row.isolate === 'ltr' ? ' dir="ltr"' : row.isolate === 'auto' ? ' dir="auto"' : ''
  return `<tr>
<td class="ph-label ph-rule" valign="top" style="padding:12px 0;border-top:1px solid ${COLORS.line};width:38%;font-size:14px;line-height:20px;color:${COLORS.muted};text-align:${align};">${escapeHtml(row.label)}</td>
<td class="ph-value ph-rule" valign="top" style="padding:12px 0;border-top:1px solid ${COLORS.line};font-size:15px;line-height:22px;font-weight:600;color:${COLORS.ink};text-align:${align};"><span${direction} style="unicode-bidi:embed;">${escapeHtml(isolated(row))}</span></td>
</tr>`
}

function accentBar(): string {
  const stripe = (color: string) =>
    `<td width="25%" height="4" style="height:4px;line-height:4px;font-size:0;background:${color};" bgcolor="${color}">&nbsp;</td>`
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${[COLORS.cyan, COLORS.magenta, COLORS.yellow, COLORS.ink].map(stripe).join('')}</tr></table>`
}

const DARK_STYLES = `
@media (max-width: 620px) {
  .ph-card { padding: 24px 20px !important; }
  .ph-heading { font-size: 24px !important; line-height: 30px !important; }
  .ph-label, .ph-value { display: block !important; width: 100% !important; }
  .ph-value { border-top: 0 !important; padding-top: 0 !important; }
  .ph-button a { display: block !important; }
}
@media (prefers-color-scheme: dark) {
  .ph-body, .ph-outer { background: #1b1714 !important; }
  .ph-card { background: #26201c !important; border-color: #4a3f37 !important; }
  .ph-heading, .ph-value { color: #f8efe7 !important; }
  .ph-text, .ph-label, .ph-footer { color: #d9cabd !important; }
  .ph-rule { border-color: #4a3f37 !important; }
  .ph-eyebrow { color: #f3a6d6 !important; }
  .ph-brand { background: ${COLORS.paper} !important; }
}`

function htmlDocument(
  content: AlertContent,
  locale: Locale,
  rendered: { subject: string; preheader: string; link: string; logo: string | null },
): string {
  const copy = ALERT_COPY[locale]
  const dir = directionOf(locale)
  const align = dir === 'rtl' ? 'right' : 'left'
  const rows = rowsOf(content, locale, copy)
    .map((row) => htmlRow(row, align))
    .join('\n')
  const logo = rendered.logo
    ? `<img src="${escapeHtml(rendered.logo)}" width="150" height="50" alt="PrintHub" style="display:block;border:0;outline:none;width:150px;height:50px;font-family:${SERIF};font-size:26px;font-weight:700;line-height:50px;color:${COLORS.ink};">`
    : `<span style="font-family:${SERIF};font-size:26px;font-weight:700;line-height:50px;color:${COLORS.ink};">PrintHub</span>`
  return `<!DOCTYPE html>
<html lang="${locale}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(rendered.subject)}</title>
<style>${DARK_STYLES}</style>
</head>
<body class="ph-body" style="margin:0;padding:0;background:${COLORS.paper};" dir="${dir}">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(rendered.preheader)}</div>
<table role="presentation" class="ph-outer" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLORS.paper};" bgcolor="${COLORS.paper}">
<tr><td align="center" style="padding:32px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;font-family:${FONT};" dir="${dir}">
<tr><td class="ph-brand" align="${align}" style="padding:16px 20px;background:${COLORS.paper};">${logo}</td></tr>
<tr><td>${accentBar()}</td></tr>
<tr><td class="ph-card" style="background:${COLORS.card};padding:32px;border:1px solid ${COLORS.line};border-top:0;text-align:${align};" bgcolor="${COLORS.card}">
<p class="ph-eyebrow" style="margin:0 0 8px;font-size:13px;line-height:18px;font-weight:700;letter-spacing:0.04em;color:${COLORS.accent};">${escapeHtml(copy.eyebrow)}</p>
<h1 class="ph-heading" style="margin:0 0 12px;font-family:${SERIF};font-size:28px;line-height:34px;font-weight:700;color:${COLORS.ink};">${escapeHtml(copy.heading[content.kind])}</h1>
<p class="ph-text" style="margin:0 0 24px;font-size:15px;line-height:23px;color:${COLORS.muted};">${escapeHtml(copy.intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${dir}">
${rows}
</table>
<table role="presentation" class="ph-button" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 12px;">
<tr><td bgcolor="${COLORS.accent}" style="background:${COLORS.accent};border-radius:8px;">
<a href="${escapeHtml(rendered.link)}" style="display:inline-block;min-width:220px;padding:15px 28px;font-size:16px;line-height:20px;font-weight:700;color:#ffffff;text-decoration:none;text-align:center;border-radius:8px;">${escapeHtml(copy.action)}</a>
</td></tr>
</table>
<p class="ph-text" style="margin:0 0 8px;font-size:13px;line-height:19px;color:${COLORS.muted};">${escapeHtml(copy.actionHint)}</p>
<p class="ph-text" style="margin:0;font-size:12px;line-height:18px;color:${COLORS.muted};">${escapeHtml(copy.linkFallback)} <span dir="ltr" style="unicode-bidi:embed;word-break:break-all;">${escapeHtml(rendered.link)}</span></p>
</td></tr>
<tr><td class="ph-footer" style="padding:20px 4px 0;font-size:12px;line-height:18px;color:${COLORS.muted};text-align:${align};">${escapeHtml(copy.footer)}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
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
