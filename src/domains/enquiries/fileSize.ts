import { CALENDAR_LOCALES, type Locale } from '@/config/locales'

export function readableSize(bytes: number, locale: Locale): string {
  const megabytes = bytes >= 1024 * 1024
  return new Intl.NumberFormat(CALENDAR_LOCALES[locale], {
    style: 'unit',
    unit: megabytes ? 'megabyte' : 'kilobyte',
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(megabytes ? bytes / (1024 * 1024) : Math.max(bytes / 1024, 0.1))
}
