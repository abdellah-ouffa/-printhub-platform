import { DEFAULT_LOCALE } from '@/config/locales'

export function previewUrl(collection: string, id: unknown, locale?: string): string {
  const query = new URLSearchParams({
    collection,
    id: String(id ?? ''),
    locale: locale || DEFAULT_LOCALE,
  })
  return `/preview?${query.toString()}`
}
