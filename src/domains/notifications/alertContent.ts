import type { Payload } from 'payload'
import { isLocale, type Locale } from '@/config/locales'
import { isCalendarDate } from '@/domains/enquiries/preferredDate'
import type { AlertContent } from './alertTemplate'
import type { AlertKind } from './outbox'

const titleOf = (value: unknown): string | null =>
  value && typeof value === 'object' && 'title' in value
    ? String((value as { title: unknown }).title ?? '').trim() || null
    : null

export async function alertContent(
  payload: Payload,
  quoteId: number,
  kind: AlertKind,
  locale: Locale,
): Promise<AlertContent | null> {
  const { docs } = await payload.find({
    collection: 'quote-requests',
    where: { id: { equals: quoteId } },
    depth: 1,
    locale,
    limit: 1,
    overrideAccess: true,
    pagination: false,
  })
  const doc = docs[0]
  if (!doc) return null
  const files = await payload.count({
    collection: 'enquiry-artwork',
    where: { quote: { equals: quoteId } },
    overrideAccess: true,
  })
  const quote = kind === 'quote'
  return {
    id: doc.id,
    reference: doc.reference,
    kind,
    receivedAt: doc.createdAt,
    name: doc.name,
    customerLocale: doc.locale && isLocale(doc.locale) ? doc.locale : null,
    service: titleOf(doc.service),
    category: quote ? titleOf(doc.category) : null,
    quantity: quote && Number.isSafeInteger(doc.quantity) ? Number(doc.quantity) : null,
    dimensions: quote ? doc.dimensions?.trim() || null : null,
    deadline: quote ? (doc.deadline ?? null) : null,
    preferredDate:
      quote && doc.deadline === 'specific' && isCalendarDate(doc.preferredDate)
        ? doc.preferredDate
        : null,
    files: files.totalDocs,
  }
}
