import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { Category, Service } from '@/payload-types'
import { resolveDestination } from './destination'
import type { ContentMode } from './publicFilter'

export type PageLink =
  | { relationTo: 'categories'; value: number | Category }
  | { relationTo: 'services'; value: number | Service }
  | null
  | undefined

export function pageHref(locale: Locale, page: PageLink, mode: ContentMode = 'public'): string {
  return resolveDestination(locale, page, { mode })?.href ?? sitePath(locale, 'quote')
}
