import type { MetadataRoute } from 'next'
import { LOCALES, type Locale } from '@/config/locales'
import { pathsForSection, sitePath } from '@/config/routes'
import { listCategories, listServices } from '@/domains/catalog/queries'
import { listReleasedArticles } from '@/domains/content/articleQueries'
import { absoluteUrl } from '@/domains/seo/structuredData'

export const dynamic = 'force-dynamic'

const SECTIONS = [
  { section: undefined, priority: 1, changeFrequency: 'weekly' },
  { section: 'services', priority: 0.9, changeFrequency: 'monthly' },
  { section: 'catalogue', priority: 0.9, changeFrequency: 'weekly' },
  { section: 'quote', priority: 0.8, changeFrequency: 'yearly' },
  { section: 'contact', priority: 0.7, changeFrequency: 'yearly' },
  { section: 'news', priority: 0.6, changeFrequency: 'weekly' },
] as const

type Entry = MetadataRoute.Sitemap[number]

const languagesOf = (paths: Record<Locale, string>) =>
  Object.fromEntries([
    ...LOCALES.map((locale) => [locale, absoluteUrl(paths[locale])]),
    ['x-default', absoluteUrl(paths.fr)],
  ])

async function detailEntries(locale: Locale): Promise<Entry[]> {
  const [services, categories, articles] = await Promise.all([
    listServices(locale),
    listCategories(locale),
    listReleasedArticles(locale),
  ])
  return [
    ...services.map(({ slug }) => ({
      url: absoluteUrl(sitePath(locale, 'services', slug)),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...categories.map(({ slug }) => ({
      url: absoluteUrl(sitePath(locale, 'catalogue', slug)),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...articles.map(({ slug, publishedAt }) => ({
      url: absoluteUrl(sitePath(locale, 'news', slug)),
      lastModified: publishedAt,
      changeFrequency: 'yearly' as const,
      priority: 0.5,
    })),
  ]
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sections = SECTIONS.flatMap(({ section, priority, changeFrequency }) => {
    const paths = pathsForSection(section)
    return LOCALES.map((locale) => ({
      url: absoluteUrl(paths[locale]),
      changeFrequency,
      priority,
      alternates: { languages: languagesOf(paths) },
    }))
  })
  const details = await Promise.all(LOCALES.map(detailEntries))
  return [...sections, ...details.flat()]
}
