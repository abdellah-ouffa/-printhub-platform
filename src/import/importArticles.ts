import type { Payload } from 'payload'
import { ARTICLES } from './articleContent'
import { findImportedId, inEachTranslation, requireId, type Ids } from './importContext'
import { paragraphs } from './richText'

export async function importArticles(payload: Payload, media: Ids): Promise<void> {
  for (const article of ARTICLES) {
    const lookup = { collection: 'articles', field: 'slug', value: article.key } as const
    if ((await findImportedId(payload, lookup)) !== null) continue
    const content = (locale: 'fr' | 'ar' | 'en') => ({
      title: article.title[locale],
      slug: article.key,
      excerpt: article.excerpt[locale],
      body: paragraphs(...article.body[locale]),
      _status: 'published' as const,
    })
    const { id } = await payload.create({
      collection: 'articles',
      locale: 'fr',
      data: {
        ...content('fr'),
        cover: requireId(media, article.cover),
        publishedAt: article.publishedAt,
        visibility: 'visible',
        isDemo: true,
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'articles',
        id,
        locale,
        data: content(locale),
      }),
    )
  }
}
