import { sql } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'
import { listFilter } from '@/domains/publishing/publicFilter'
import { transactionDb } from './rowLock'

export type SelectedCategory = { id: number; service: number | null }
export type Selection = { service: number | null; category: number | null }

export class ProductMismatchError extends Error {
  constructor() {
    super('product-mismatch')
    this.name = 'ProductMismatchError'
  }
}

const idOf = (value: unknown): number | null =>
  typeof value === 'number'
    ? value
    : value && typeof value === 'object' && 'id' in value && typeof value.id === 'number'
      ? value.id
      : null

export function matchSelection(
  service: number | null,
  category: SelectedCategory | null,
): Selection | 'product-mismatch' {
  if (!category) return { service, category: null }
  if (service !== null && category.service !== null && category.service !== service) {
    return 'product-mismatch'
  }
  return { service: service ?? category.service, category: category.id }
}

async function publicService(
  payload: Payload,
  id: number | null,
  req?: PayloadRequest,
): Promise<number | null> {
  if (id === null) return null
  const { totalDocs } = await payload.count({
    collection: 'services',
    where: { and: [{ id: { equals: id } }, listFilter('public')] },
    req,
  })
  return totalDocs > 0 ? id : null
}

async function publicCategory(
  payload: Payload,
  id: number | null,
  req?: PayloadRequest,
): Promise<SelectedCategory | null> {
  if (id === null) return null
  const { docs } = await payload.find({
    collection: 'categories',
    where: { and: [{ id: { equals: id } }, listFilter('public')] },
    select: { service: true },
    depth: 0,
    limit: 1,
    req,
  })
  const found = docs[0]
  if (!found) return null
  return { id: found.id, service: await publicService(payload, idOf(found.service), req) }
}

export async function resolveSelection(
  payload: Payload,
  requested: Selection,
  req?: PayloadRequest,
): Promise<Selection | 'product-mismatch'> {
  const [service, category] = await Promise.all([
    publicService(payload, requested.service, req),
    publicCategory(payload, requested.category, req),
  ])
  return matchSelection(service, category)
}

async function lockSelection(req: PayloadRequest, requested: Selection): Promise<void> {
  const db = await transactionDb(req, 'quote-selection')
  let linked: unknown = null
  if (requested.category !== null) {
    const { rows } = await db.execute(
      sql`SELECT service_id FROM categories WHERE id = ${requested.category} FOR SHARE`,
    )
    linked = rows[0]?.service_id ?? null
  }
  const services = [requested.service, typeof linked === 'number' ? linked : null]
    .filter((id): id is number => id !== null)
    .sort((first, second) => first - second)
  for (const id of new Set(services)) {
    await db.execute(sql`SELECT id FROM services WHERE id = ${id} FOR SHARE`)
  }
}

export async function persistedSelection(
  req: PayloadRequest,
  requested: Selection,
): Promise<Selection> {
  await lockSelection(req, requested)
  const selection = await resolveSelection(req.payload, requested, req)
  if (selection === 'product-mismatch') throw new ProductMismatchError()
  return selection
}
