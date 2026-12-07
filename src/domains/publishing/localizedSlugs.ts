import type { Payload } from 'payload'
import { LOCALES, type Locale } from '@/config/locales'
import type { ContentMode } from './publicFilter'

type PageCollection = 'categories' | 'services' | 'articles'
export type LocalizedSlugs = Partial<Record<Locale, string>>

export async function loadLocalizedSlugs(
  payload: Payload,
  mode: ContentMode,
  collection: PageCollection,
  id: number,
): Promise<LocalizedSlugs> {
  const slugs: LocalizedSlugs = {}
  for (const locale of LOCALES) {
    const doc = await payload.findByID({
      collection,
      id,
      locale,
      draft: mode === 'preview',
      depth: 0,
      select: { slug: true },
    })
    if (doc.slug) slugs[locale] = doc.slug
  }
  return slugs
}
