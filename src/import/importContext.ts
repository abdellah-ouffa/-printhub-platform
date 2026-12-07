import type { Payload } from 'payload'
import { LOCALES, type Locale } from '@/config/locales'

export type Ids = ReadonlyMap<string, number>
export const TRANSLATED_LOCALES = LOCALES.filter((locale) => locale !== 'fr')

export type ImportedCollection =
  | 'media'
  | 'services'
  | 'categories'
  | 'product-families'
  | 'articles'
  | 'campaigns'
  | 'offers'
  | 'client-references'
  | 'announcements'

type Lookup = { collection: ImportedCollection; field: string; value: string }

export async function findImportedId(
  payload: Payload,
  { collection, field, value }: Lookup,
): Promise<number | null> {
  const { docs } = await payload.find({
    collection,
    where: { [field]: { equals: value } },
    locale: 'fr',
    draft: true,
    limit: 1,
    depth: 0,
  })
  return docs[0]?.id ?? null
}

export function requireId(ids: Ids, key: string): number {
  const id = ids.get(key)
  if (id === undefined) throw new Error(`The demo dataset refers to unknown content: ${key}`)
  return id
}

export function inEachTranslation(save: (locale: Locale) => Promise<unknown>): Promise<void> {
  return TRANSLATED_LOCALES.reduce(
    (previous, locale) => previous.then(() => save(locale)).then(() => undefined),
    Promise.resolve(),
  )
}
