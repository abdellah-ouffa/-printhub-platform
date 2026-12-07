import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import { listCategories, listServices } from '@/domains/catalog/queries'
import { listReleasedArticles } from '@/domains/content/articleQueries'
import { listMenuFamilies } from '@/domains/navigation/productMenuQuery'
import type { SearchEntry } from './matchSearch'

export async function buildSearchIndex(locale: Locale): Promise<SearchEntry[]> {
  const [families, categories, services, articles] = await Promise.all([
    listMenuFamilies(locale),
    listCategories(locale),
    listServices(locale),
    listReleasedArticles(locale),
  ])
  const entries: SearchEntry[] = [
    ...categories.map((category) => ({
      id: `category-${category.id}`,
      kind: 'category' as const,
      label: category.title,
      context: category.summary,
      href: sitePath(locale, 'catalogue', category.slug),
      thumbnail: category.cover?.thumbnail ?? null,
    })),
    ...families.flatMap((family) =>
      family.groups.flatMap((group) =>
        group.items.map((item) => ({
          id: `product-${item.id}`,
          kind: 'product' as const,
          label: item.label,
          context: `${family.title} · ${group.title}`,
          href: item.href,
          thumbnail: item.image?.thumbnail ?? family.image?.thumbnail ?? null,
        })),
      ),
    ),
    ...services.map((service) => ({
      id: `service-${service.id}`,
      kind: 'service' as const,
      label: service.title,
      context: service.summary,
      href: sitePath(locale, 'services', service.slug),
      thumbnail: service.image?.thumbnail ?? null,
    })),
    ...articles.map((article) => ({
      id: `article-${article.id}`,
      kind: 'article' as const,
      label: article.title,
      context: article.excerpt,
      href: sitePath(locale, 'news', article.slug),
      thumbnail: article.cover?.thumbnail ?? null,
    })),
  ]
  const seen = new Set<string>()
  return entries.filter(({ label, href }) => {
    const key = `${label}|${href}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
