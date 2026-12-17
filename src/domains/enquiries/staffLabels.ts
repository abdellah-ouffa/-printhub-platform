import type { Translated } from '@/config/adminLabels'
import type { DEADLINES } from './quoteSchema'

export const DIMENSIONS_LABEL: Translated = {
  fr: 'Format ou dimensions',
  ar: 'المقاس أو الأبعاد',
  en: 'Format or dimensions',
}

export const PREFERRED_DATE_LABEL: Translated = {
  fr: 'Date souhaitée — à confirmer',
  ar: 'التاريخ المرغوب — يحتاج إلى تأكيد',
  en: 'Preferred date — to be confirmed',
}

export const DEADLINE_LABELS: Record<(typeof DEADLINES)[number], Translated> = {
  flexible: { fr: 'Pas de date précise', ar: 'بدون تاريخ محدد', en: 'No fixed date' },
  'two-weeks': { fr: 'Sous 2 semaines', ar: 'خلال أسبوعين', en: 'Within 2 weeks' },
  'one-month': { fr: 'Sous 1 mois', ar: 'خلال شهر', en: 'Within 1 month' },
  specific: { fr: 'Date précise', ar: 'تاريخ محدد', en: 'Specific date' },
}
