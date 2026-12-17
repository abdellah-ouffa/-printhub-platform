import { translatedText, type Translated } from '@/config/adminLabels'
import { isCalendarDate } from './preferredDate'

const VALIDATION = {
  quantity: {
    fr: 'Indiquez une quantité entière positive.',
    ar: 'أدخلوا كمية بعدد صحيح موجب.',
    en: 'Enter a positive whole quantity.',
  },
  preferredDate: {
    fr: 'Indiquez une date réelle au format AAAA-MM-JJ.',
    ar: 'أدخلوا تاريخًا صحيحًا بصيغة YYYY-MM-DD.',
    en: 'Enter a real date in the YYYY-MM-DD format.',
  },
} satisfies Record<string, Translated>

type Validation = { req?: { i18n?: { language?: string } } }

export const validQuantity = (value: unknown, { req }: Validation = {}) =>
  value === null ||
  value === undefined ||
  (Number.isSafeInteger(value) && Number(value) >= 1) ||
  translatedText(VALIDATION.quantity, req?.i18n?.language)

export const validPreferredDate = (value: unknown, { req }: Validation = {}) =>
  value === null ||
  value === undefined ||
  isCalendarDate(value) ||
  translatedText(VALIDATION.preferredDate, req?.i18n?.language)
