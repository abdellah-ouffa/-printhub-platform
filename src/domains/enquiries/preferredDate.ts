import {
  BUSINESS_TIME_ZONE,
  CALENDAR_LOCALES,
  CALENDAR_OPTIONS,
  type Locale,
} from '@/config/locales'

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const FIRST_YEAR = 1
const LAST_YEAR = 9999

export type DateProblem = 'invalid-date' | 'past-date'

function utcDate(value: string): Date | null {
  const match = CALENDAR_DATE.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (year < FIRST_YEAR || year > LAST_YEAR) return null
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  const exact =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  return exact ? date : null
}

export function isCalendarDate(value: unknown): value is string {
  return typeof value === 'string' && utcDate(value) !== null
}

export function businessToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...CALENDAR_OPTIONS,
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

export function preferredDateProblem(value: string, now: Date = new Date()): DateProblem | null {
  if (!isCalendarDate(value)) return 'invalid-date'
  return value < businessToday(now) ? 'past-date' : null
}

export function formatCalendarDate(value: string, locale: Locale): string | null {
  const date = utcDate(value)
  if (!date) return null
  return new Intl.DateTimeFormat(CALENDAR_LOCALES[locale], {
    dateStyle: 'full',
    timeZone: 'UTC',
    ...CALENDAR_OPTIONS,
  }).format(date)
}
