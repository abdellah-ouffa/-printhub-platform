import { WORKSPACE_COPY } from '@/components/admin/enquiry/copy'
import {
  BUSINESS_TIME_ZONE,
  CALENDAR_LOCALES,
  CALENDAR_OPTIONS,
  LOCALE_NAMES,
  type Locale,
} from '@/config/locales'
import type { DEADLINES } from '@/domains/enquiries/quoteSchema'
import type { AlertCopy } from './alertCopy'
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

export type Row = { label: string; value: string; isolate: 'ltr' | 'auto' | null }

const LTR_ISOLATE = ['\u2066', '\u2069']
const AUTO_ISOLATE = ['\u2068', '\u2069']

export function cleanText(value: string, max: number): string {
  const single = [...value]
    .map((character) => (hasControlCharacter(character) ? ' ' : character))
    .join('')
    .replace(/[\u2066-\u2069\u202a-\u202e]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return single.length > max ? `${single.slice(0, max - 1)}…` : single
}

export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)

export function receivedText(value: string, locale: Locale, copy: AlertCopy): string {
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

export function rowsOf(content: AlertContent, locale: Locale, copy: AlertCopy): Row[] {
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

export function isolated(row: Row): string {
  if (row.isolate === 'ltr') return `${LTR_ISOLATE[0]}${row.value}${LTR_ISOLATE[1]}`
  if (row.isolate === 'auto') return `${AUTO_ISOLATE[0]}${row.value}${AUTO_ISOLATE[1]}`
  return row.value
}
