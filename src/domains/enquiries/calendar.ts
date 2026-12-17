import { CALENDAR_LOCALES, CALENDAR_OPTIONS, FIRST_WEEKDAY, type Locale } from '@/config/locales'
import { isCalendarDate } from './preferredDate'

export const LAST_CALENDAR_DATE = '9999-12-31'
const DAY_MS = 86_400_000

export type CalendarKey = {
  key: string
  shiftKey?: boolean
  rtl?: boolean
}

function toDate(iso: string): Date {
  const date = new Date(0)
  date.setUTCFullYear(
    Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10)),
  )
  return date
}

function toIso(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, '0')
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function daysInMonth(year: number, monthIndex: number): number {
  const date = new Date(0)
  date.setUTCFullYear(year, monthIndex + 1, 0)
  return date.getUTCDate()
}

export function clampDate(iso: string, min: string, max: string = LAST_CALENDAR_DATE): string {
  if (iso < min) return min
  return iso > max ? max : iso
}

export function shiftDays(iso: string, days: number): string {
  const shifted = new Date(toDate(iso).getTime() + days * DAY_MS)
  return shifted.getUTCFullYear() > 9999 ? LAST_CALENDAR_DATE : toIso(shifted)
}

export function shiftMonths(iso: string, months: number): string {
  const date = toDate(iso)
  const total = date.getUTCFullYear() * 12 + date.getUTCMonth() + months
  const year = Math.floor(total / 12)
  if (year > 9999) return LAST_CALENDAR_DATE
  const monthIndex = total - year * 12
  const day = Math.min(date.getUTCDate(), daysInMonth(year, monthIndex))
  const shifted = new Date(0)
  shifted.setUTCFullYear(year, monthIndex, day)
  return toIso(shifted)
}

function weekdayIndex(iso: string, firstWeekday: number): number {
  return (toDate(iso).getUTCDay() - (firstWeekday % 7) + 7) % 7
}

export function weekStart(iso: string, firstWeekday: number = FIRST_WEEKDAY): string {
  return shiftDays(iso, -weekdayIndex(iso, firstWeekday))
}

export function weekEnd(iso: string, firstWeekday: number = FIRST_WEEKDAY): string {
  return shiftDays(iso, 6 - weekdayIndex(iso, firstWeekday))
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7)
}

export function monthGrid(iso: string, firstWeekday: number = FIRST_WEEKDAY): (string | null)[][] {
  const date = toDate(iso)
  const year = date.getUTCFullYear()
  const monthIndex = date.getUTCMonth()
  const first = `${monthOf(iso)}-01`
  const lead = weekdayIndex(first, firstWeekday)
  const length = daysInMonth(year, monthIndex)
  const cells: (string | null)[] = Array.from({ length: lead }, () => null)
  for (let day = 0; day < length; day += 1) cells.push(shiftDays(first, day))
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (string | null)[][] = []
  for (let start = 0; start < cells.length; start += 7) weeks.push(cells.slice(start, start + 7))
  return weeks
}

export function keyTarget(
  iso: string,
  { key, shiftKey = false, rtl = false }: CalendarKey,
  firstWeekday: number = FIRST_WEEKDAY,
): string | null {
  const forward = rtl ? -1 : 1
  switch (key) {
    case 'ArrowRight':
      return shiftDays(iso, forward)
    case 'ArrowLeft':
      return shiftDays(iso, -forward)
    case 'ArrowDown':
      return shiftDays(iso, 7)
    case 'ArrowUp':
      return shiftDays(iso, -7)
    case 'Home':
      return weekStart(iso, firstWeekday)
    case 'End':
      return weekEnd(iso, firstWeekday)
    case 'PageDown':
      return shiftMonths(iso, shiftKey ? 12 : 1)
    case 'PageUp':
      return shiftMonths(iso, shiftKey ? -12 : -1)
    default:
      return null
  }
}

export function calendarFormat(locale: Locale, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(CALENDAR_LOCALES[locale], {
    timeZone: 'UTC',
    ...options,
    ...CALENDAR_OPTIONS,
  })
}

export function monthTitle(iso: string, locale: Locale): string {
  return calendarFormat(locale, { month: 'long', year: 'numeric' }).format(toDate(iso))
}

export function dayNumber(iso: string, locale: Locale): string {
  return calendarFormat(locale, { day: 'numeric' }).format(toDate(iso))
}

export function weekdayNames(
  locale: Locale,
  firstWeekday: number = FIRST_WEEKDAY,
): { short: string; long: string }[] {
  const short = calendarFormat(locale, { weekday: 'short' })
  const long = calendarFormat(locale, { weekday: 'long' })
  const monday = '2024-01-01'
  return Array.from({ length: 7 }, (_, index) => {
    const date = toDate(shiftDays(monday, (firstWeekday - 1 + index + 7) % 7))
    return { short: short.format(date), long: long.format(date) }
  })
}

export function isSelectableDate(iso: unknown, today: string): iso is string {
  return isCalendarDate(iso) && iso >= today
}
