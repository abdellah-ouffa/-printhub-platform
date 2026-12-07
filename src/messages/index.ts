import type { Locale } from '@/config/locales'
import { ar } from './ar'
import { en } from './en'
import { fr, type Messages } from './fr'

export type { Messages }

const MESSAGES: Record<Locale, Messages> = { fr, ar, en }

export function messagesFor(locale: Locale): Messages {
  return MESSAGES[locale]
}
