import { BUSINESS_TIME_ZONE, type Locale } from '@/config/locales'

const REGIONAL_LOCALES: Record<Locale, string> = { fr: 'fr-MA', ar: 'ar-MA', en: 'en-GB' }

export function formatDate(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(REGIONAL_LOCALES[locale], {
    dateStyle: 'long',
    timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(value))
}
