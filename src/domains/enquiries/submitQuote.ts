import { unlink } from 'node:fs/promises'
import path from 'node:path'
import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from 'payload'
import { env } from '@/config/env'
import { currentRoute } from '@/domains/notifications/NotificationSettings'
import { recordEnquiryEvent } from '@/domains/notifications/outbox'
import { listFilter } from '@/domains/publishing/publicFilter'
import type { Attachment } from './attachments'
import type { EnquiryInput } from './quoteSchema'
import { createReference } from './reference'
import { transactionDb } from './rowLock'
import { persistedSelection } from './selection'

type SelectableCollection = 'services'

async function findReference(payload: Payload, submissionKey: string): Promise<string | null> {
  const { docs } = await payload.find({
    collection: 'quote-requests',
    where: { submissionKey: { equals: submissionKey } },
    select: { reference: true },
    limit: 1,
    depth: 0,
  })
  return docs[0]?.reference ?? null
}

async function keepIfPublic(
  req: PayloadRequest,
  collection: SelectableCollection,
  id: number | null,
): Promise<number | null> {
  if (id === null) return null
  const { totalDocs } = await req.payload.count({
    collection,
    where: { and: [{ id: { equals: id } }, listFilter('public')] },
    req,
  })
  return totalDocs > 0 ? id : null
}

async function keepIfInCategory(
  req: PayloadRequest,
  category: number | null,
  image: number | null,
): Promise<number | null> {
  if (category === null || image === null) return null
  const { totalDocs } = await req.payload.count({
    collection: 'categories',
    where: { and: [{ id: { equals: category } }, { 'gallery.image': { equals: image } }] },
    req,
  })
  return totalDocs > 0 ? image : null
}

async function quoteDetails(req: PayloadRequest, input: EnquiryInput) {
  if (input.kind === 'contact') {
    return { service: await keepIfPublic(req, 'services', input.service) }
  }
  const selection = await persistedSelection(req, input)
  return {
    ...selection,
    image: await keepIfInCategory(req, selection.category, input.image),
    dimensions: input.dimensions,
    quantity: input.quantity,
    deadline: input.deadline,
    preferredDate: input.preferredDate,
  }
}

async function saveEnquiry(
  req: PayloadRequest,
  input: EnquiryInput,
  attachments: Attachment[],
  customer: number | null,
): Promise<string> {
  const quote = await req.payload.create({
    collection: 'quote-requests',
    data: {
      kind: input.kind,
      submissionKey: input.submissionKey,
      locale: input.locale,
      name: input.name,
      contact: input.contact,
      message: input.message,
      ...(await quoteDetails(req, input)),
      customer,
      reference: createReference(new Date()),
      status: 'new',
      revision: 0,
    },
    req,
  })
  for (const attachment of attachments) {
    await req.payload.create({
      collection: 'enquiry-artwork',
      data: { quote: quote.id },
      file: attachment,
      req,
    })
  }
  await recordEnquiryEvent(await transactionDb(req, 'enquiry-notification'), {
    quoteId: quote.id,
    kind: input.kind,
    route: await currentRoute(req.payload, input.kind, req),
  })
  return quote.reference
}

async function discardFiles(attachments: Attachment[]): Promise<void> {
  await Promise.allSettled(
    attachments.map((attachment) => unlink(path.join(env.ARTWORK_DIR, attachment.name))),
  )
}

export async function submitEnquiry(
  payload: Payload,
  input: EnquiryInput,
  attachments: Attachment[],
  customer: number | null = null,
): Promise<string> {
  const existing = await findReference(payload, input.submissionKey)
  if (existing) return existing

  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  try {
    const reference = await saveEnquiry(req, input, attachments, customer)
    await commitTransaction(req)
    return reference
  } catch (error) {
    await killTransaction(req)
    await discardFiles(attachments)
    const concurrent = await findReference(payload, input.submissionKey)
    if (concurrent) return concurrent
    throw error
  }
}
