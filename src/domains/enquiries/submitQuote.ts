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
import { listFilter } from '@/domains/publishing/publicFilter'
import type { Attachment } from './attachments'
import type { QuoteInput } from './quoteSchema'
import { createReference } from './reference'

type SelectableCollection = 'services' | 'categories'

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

async function saveQuote(
  req: PayloadRequest,
  input: QuoteInput,
  attachments: Attachment[],
  customer: number | null,
): Promise<string> {
  const service = await keepIfPublic(req, 'services', input.service)
  const category = await keepIfPublic(req, 'categories', input.category)
  const image = await keepIfInCategory(req, category, input.image)
  const quote = await req.payload.create({
    collection: 'quote-requests',
    data: {
      ...input,
      service,
      category,
      image,
      customer,
      reference: createReference(new Date()),
      status: 'new',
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
  return quote.reference
}

async function discardFiles(attachments: Attachment[]): Promise<void> {
  await Promise.allSettled(
    attachments.map((attachment) => unlink(path.join(env.ARTWORK_DIR, attachment.name))),
  )
}

export async function submitQuote(
  payload: Payload,
  input: QuoteInput,
  attachments: Attachment[],
  customer: number | null = null,
): Promise<string> {
  const existing = await findReference(payload, input.submissionKey)
  if (existing) return existing

  const req = await createLocalReq({}, payload)
  await initTransaction(req)
  try {
    const reference = await saveQuote(req, input, attachments, customer)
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
