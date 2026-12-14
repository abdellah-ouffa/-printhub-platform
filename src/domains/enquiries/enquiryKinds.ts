export const SUBMITTED_KINDS = ['contact', 'quote'] as const
export const UNCLASSIFIED = 'unclassified'
export const STORED_KINDS = [...SUBMITTED_KINDS, UNCLASSIFIED] as const

export type SubmittedKind = (typeof SUBMITTED_KINDS)[number]
export type StoredKind = (typeof STORED_KINDS)[number]

export const KIND_LABELS: Record<StoredKind, { fr: string; ar: string; en: string }> = {
  contact: { fr: 'Message de contact', ar: 'رسالة تواصل', en: 'Contact message' },
  quote: { fr: 'Demande de devis', ar: 'طلب عرض سعر', en: 'Quote request' },
  unclassified: { fr: 'À classer', ar: 'بانتظار التصنيف', en: 'To classify' },
}

export const QUOTE_ONLY_STATUSES = ['quoted', 'won'] as const

export function isSubmittedKind(value: unknown): value is SubmittedKind {
  return SUBMITTED_KINDS.some((kind) => kind === value)
}

export function allowsStatus(kind: unknown, status: unknown): boolean {
  return kind !== 'contact' || !QUOTE_ONLY_STATUSES.some((quoteOnly) => quoteOnly === status)
}

export const STATUSES = ['new', 'in-progress', 'quoted', 'won', 'closed'] as const
export type EnquiryStatus = (typeof STATUSES)[number]

export const STATUS_LABELS: Record<EnquiryStatus, { fr: string; ar: string; en: string }> = {
  new: { fr: 'Nouvelle', ar: 'جديد', en: 'New' },
  'in-progress': { fr: 'En cours', ar: 'قيد المعالجة', en: 'In progress' },
  quoted: { fr: 'Devis envoyé', ar: 'تم إرسال العرض', en: 'Quote sent' },
  won: { fr: 'Acceptée', ar: 'مقبول', en: 'Accepted' },
  closed: { fr: 'Clôturée', ar: 'مغلق', en: 'Closed' },
}
