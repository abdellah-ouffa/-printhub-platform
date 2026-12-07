import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import { loadLocalizedSlugs, type LocalizedSlugs } from '@/domains/publishing/localizedSlugs'
import { detailFilter, listFilter } from '@/domains/publishing/publicFilter'
import type { Article } from '@/payload-types'

const MAX_LISTED = 100

export type ArticleCard = {
  id: number
  slug: string
  title: string
  excerpt: string
  cover: ImageView | null
  publishedAt: string
}
export type ArticlePage = ArticleCard & { body: Article['body']; slugs: LocalizedSlugs }

function toArticleCard(article: Article): ArticleCard[] {
  const { id, slug, title, excerpt, cover, publishedAt } = article
  if (!slug || !title) return []
  return [{ id, slug, title, excerpt: excerpt ?? '', cover: toImageView(cover), publishedAt }]
}

const loadArticles = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<ArticleCard[]> => {
    const { docs } = await payload.find({
      collection: 'articles',
      locale,
      where: listFilter(mode),
      draft: mode === 'preview',
      sort: '-publishedAt',
      limit: MAX_LISTED,
      depth: 1,
    })
    return docs.flatMap(toArticleCard)
  },
)

const loadArticle = contentQuery(
  async (
    { payload, mode },
    locale: Locale,
    slug: string,
  ): Promise<(ArticlePage & { isPublic: boolean }) | null> => {
    const { docs } = await payload.find({
      collection: 'articles',
      locale,
      where: { and: [{ slug: { equals: slug } }, detailFilter(mode)] },
      draft: mode === 'preview',
      limit: 1,
      depth: 1,
    })
    const article = docs[0]
    const card = article ? toArticleCard(article)[0] : undefined
    if (!article || !card) return null
    return {
      ...card,
      body: article.body,
      slugs: await loadLocalizedSlugs(payload, mode, 'articles', article.id),
      isPublic: mode === 'public',
    }
  },
)

const isReleased = ({ publishedAt }: ArticleCard) => Date.parse(publishedAt) <= Date.now()

export async function listReleasedArticles(locale: Locale): Promise<ArticleCard[]> {
  return (await loadArticles(locale)).filter(isReleased)
}

export async function getReleasedArticle(
  locale: Locale,
  slug: string,
): Promise<ArticlePage | null> {
  const article = await loadArticle(locale, slug)
  return article && (!article.isPublic || isReleased(article)) ? article : null
}
