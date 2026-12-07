export const LOCALES = ['fr', 'ar', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'fr'

export function isLocale(value: string): value is Locale {
  return LOCALES.some((locale) => locale === value)
}

export function directionOf(locale: Locale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

export const LOCALE_NAMES: Record<Locale, { short: string; full: string }> = {
  fr: { short: 'FR', full: 'Français' },
  ar: { short: 'عربي', full: 'العربية' },
  en: { short: 'EN', full: 'English' },
}

export const BUSINESS_TIME_ZONE = 'Africa/Casablanca'
