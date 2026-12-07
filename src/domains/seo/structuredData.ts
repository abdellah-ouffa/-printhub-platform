import { env } from '@/config/env'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { BusinessView } from '@/domains/content/settingsQuery'

export type JsonLd = Record<string, unknown>

export const BUSINESS_LOCALITY = 'Marrakech'
export const BUSINESS_COUNTRY = 'MA'
const LOGO_PATH = '/brand/printhub-logo-engraved-colour-480.webp'
export const DEFAULT_SHARE_IMAGE = '/brand/og-default.jpg'

export const absoluteUrl = (path: string): string => new URL(path, env.SERVER_URL).toString()
export const organizationId = (): string => absoluteUrl('/#organization')

export function localBusiness(locale: Locale, business: BusinessView): JsonLd {
  const phone = business.phones[0]?.number
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': organizationId(),
    name: 'PrintHub',
    description: business.tagline || undefined,
    url: absoluteUrl(sitePath(locale)),
    logo: absoluteUrl(LOGO_PATH),
    image: absoluteUrl(DEFAULT_SHARE_IMAGE),
    telephone: phone || undefined,
    email: business.email || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address || undefined,
      addressLocality: BUSINESS_LOCALITY,
      addressCountry: BUSINESS_COUNTRY,
    },
    geo: business.coordinates ? { '@type': 'GeoCoordinates', ...business.coordinates } : undefined,
    hasMap: business.placeUrl ?? undefined,
    areaServed: { '@type': 'City', name: BUSINESS_LOCALITY },
    sameAs: business.socialLinks.map(({ url }) => url),
  }
}

export function website(locale: Locale): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': absoluteUrl('/#website'),
    name: 'PrintHub',
    url: absoluteUrl(sitePath(locale)),
    inLanguage: locale,
    publisher: { '@id': organizationId() },
  }
}

export function breadcrumbList(crumbs: { label: string; href?: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: crumb.href ? absoluteUrl(crumb.href) : undefined,
    })),
  }
}

type ServiceFacts = { name: string; description: string; path: string; image?: string | null }

export function serviceData(locale: Locale, service: ServiceFacts): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description,
    url: absoluteUrl(service.path),
    image: service.image ? absoluteUrl(service.image) : undefined,
    inLanguage: locale,
    provider: { '@id': organizationId() },
    areaServed: { '@type': 'City', name: BUSINESS_LOCALITY },
  }
}

export function serviceList(services: ServiceFacts[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: services.map((service, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(service.path),
      name: service.name,
    })),
  }
}

type ArticleFacts = {
  title: string
  description: string
  path: string
  image?: string | null
  publishedAt: string
}

export function articleData(locale: Locale, article: ArticleFacts): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    url: absoluteUrl(article.path),
    image: absoluteUrl(article.image ?? DEFAULT_SHARE_IMAGE),
    datePublished: article.publishedAt,
    inLanguage: locale,
    author: { '@id': organizationId() },
    publisher: { '@id': organizationId() },
  }
}
