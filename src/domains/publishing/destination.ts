import { env } from '@/config/env'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { ContentMode } from './publicFilter'

const SECTION_OF = { categories: 'catalogue', services: 'services', articles: 'news' } as const

type DestinationPage = {
  slug?: string | null
  title?: string | null
  _status?: 'draft' | 'published' | null
  visibility?: string | null
  isDemo?: boolean | null
  publishedAt?: string | null
}

export type DestinationReference =
  { relationTo: keyof typeof SECTION_OF; value: number | DestinationPage } | null | undefined

export type Destination = { href: string; availableFrom: string | null }

type DestinationRules = { mode?: ContentMode; showDemo?: boolean }

function isPublicPage(page: DestinationPage, showDemo: boolean): boolean {
  const isPublished = page._status === 'published' && page.visibility === 'visible'
  return isPublished && (!page.isDemo || showDemo)
}

function targetOf(reference: DestinationReference): DestinationPage | null {
  const page = reference && typeof reference.value === 'object' ? reference.value : null
  return page?.slug && page.title ? page : null
}

export function resolveDestination(
  locale: Locale,
  reference: DestinationReference,
  { mode = 'public', showDemo = env.SHOW_DEMO_CONTENT }: DestinationRules = {},
): Destination | null {
  const page = targetOf(reference)
  if (!reference || !page?.slug) return null
  const href = sitePath(locale, SECTION_OF[reference.relationTo], page.slug)
  if (mode === 'preview') return { href, availableFrom: null }
  if (!isPublicPage(page, showDemo)) return null
  if (reference.relationTo !== 'articles') return { href, availableFrom: null }
  return page.publishedAt ? { href, availableFrom: page.publishedAt } : null
}

export function isAvailable(
  destination: Destination | null,
  now: Date,
): destination is Destination {
  if (!destination) return false
  return !destination.availableFrom || Date.parse(destination.availableFrom) <= now.getTime()
}

export function hrefOrFallback(
  destination: Destination | null,
  fallback: string,
  now: Date,
): string {
  return isAvailable(destination, now) ? destination.href : fallback
}
