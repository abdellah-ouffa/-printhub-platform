import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import { normalizeSearch } from '@/domains/search/matchSearch'
import { buildSearchIndex } from '@/domains/search/searchIndex'
import { listCategories, listServices, type CategoryCard, type ServiceCard } from './queries'

export type ServiceChip = { label: string; href: string | null }
export type ServiceEntry = Omit<ServiceCard, 'highlights'> & { href: string; chips: ServiceChip[] }

const LINKABLE_KINDS = new Set(['product', 'category'])

export async function listServiceEntries(locale: Locale): Promise<ServiceEntry[]> {
  const [services, categories, index] = await Promise.all([
    listServices(locale),
    listCategories(locale),
    buildSearchIndex(locale),
  ])
  const categoryHref = new Map(
    categories.map(({ id, slug }) => [id, sitePath(locale, 'catalogue', slug)]),
  )
  const namedHref = new Map<string, string>()
  for (const entry of index) {
    const name = normalizeSearch(entry.label)
    if (LINKABLE_KINDS.has(entry.kind) && !namedHref.has(name)) namedHref.set(name, entry.href)
  }
  const fallbackChips = (service: ServiceCard): ServiceChip[] =>
    categories
      .filter((category: CategoryCard) => category.serviceId === service.id)
      .map(({ title, slug }) => ({ label: title, href: sitePath(locale, 'catalogue', slug) }))

  return services.map(({ highlights, ...service }) => ({
    ...service,
    href: sitePath(locale, 'services', service.slug),
    chips:
      highlights.length > 0
        ? highlights.map(({ label, categoryId }) => ({
            label,
            href:
              (categoryId !== null ? categoryHref.get(categoryId) : undefined) ??
              namedHref.get(normalizeSearch(label)) ??
              null,
          }))
        : fallbackChips({ highlights, ...service }),
  }))
}
