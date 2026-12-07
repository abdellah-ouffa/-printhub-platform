import { LOCALES, type Locale } from './locales'

type Section = 'catalogue' | 'services' | 'news' | 'quote' | 'contact' | 'account'
export type LocalizedPaths = Record<Locale, string>

export function sitePath(locale: Locale, section?: Section, slug?: string): string {
  const parts = [locale, section, slug].filter((part) => part !== undefined)
  return `/${parts.map(encodeURIComponent).join('/')}`
}

export function pathsForSection(section?: Section): LocalizedPaths {
  return { fr: sitePath('fr', section), ar: sitePath('ar', section), en: sitePath('en', section) }
}

export function pathsForSlugs(
  section: Section,
  slugs: Partial<Record<Locale, string>>,
): LocalizedPaths {
  const paths = pathsForSection(section)
  for (const locale of LOCALES) {
    const slug = slugs[locale]
    if (slug) paths[locale] = sitePath(locale, section, slug)
  }
  return paths
}
