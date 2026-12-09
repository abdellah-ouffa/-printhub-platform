import type { Payload } from 'payload'
import type { Locale } from '@/config/locales'
import type { QuoteRequest } from '@/payload-types'

export type RequestStatus = QuoteRequest['status']

export type CustomerRequest = {
  id: number
  reference: string
  status: RequestStatus
  subject: string | null
  createdAt: string
}

const MAX_LISTED = 50

const titleOf = (relation: QuoteRequest['service'] | QuoteRequest['category']) =>
  relation && typeof relation === 'object' ? relation.title || null : null

export async function listCustomerRequests(
  payload: Payload,
  customerId: number,
  locale: Locale,
): Promise<CustomerRequest[]> {
  const { docs } = await payload.find({
    collection: 'quote-requests',
    where: { customer: { equals: customerId } },
    sort: '-createdAt',
    limit: MAX_LISTED,
    depth: 1,
    locale,
  })
  return docs.map((request) => ({
    id: request.id,
    reference: request.reference,
    status: request.status,
    subject: titleOf(request.category) ?? titleOf(request.service),
    createdAt: request.createdAt,
  }))
}
