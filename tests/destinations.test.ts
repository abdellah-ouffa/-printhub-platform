import { describe, expect, it } from 'vitest'
import { hrefOrFallback, resolveDestination } from '@/domains/publishing/destination'

const NOW = new Date('2026-12-07T12:00:00Z')
const page = (changes: Record<string, unknown> = {}) => ({
  slug: 'flyers',
  title: 'Flyers',
  _status: 'published' as const,
  visibility: 'visible',
  isDemo: false,
  ...changes,
})
const category = (changes?: Record<string, unknown>) => ({
  relationTo: 'categories' as const,
  value: page(changes),
})
const article = (publishedAt: string | null, changes?: Record<string, unknown>) => ({
  relationTo: 'articles' as const,
  value: page({ slug: 'guide', title: 'Guide', publishedAt, ...changes }),
})
const resolve = (reference: Parameters<typeof resolveDestination>[1], showDemo = false) =>
  hrefOrFallback(resolveDestination('fr', reference, { showDemo }), '/fr/quote', NOW)

describe('campaign and announcement destinations', () => {
  it('links to published, visible pages in the requested language', () => {
    expect(resolve(category())).toBe('/fr/catalogue/flyers')
    expect(resolve({ relationTo: 'services', value: page({ slug: 'signage' }) })).toBe(
      '/fr/services/signage',
    )
    expect(resolve(article('2026-12-01T00:00:00Z'))).toBe('/fr/news/guide')
  })

  it('falls back for drafts, hidden pages and deleted pages', () => {
    expect(resolve(category({ _status: 'draft' }))).toBe('/fr/quote')
    expect(resolve(category({ visibility: 'hidden' }))).toBe('/fr/quote')
    expect(resolve({ relationTo: 'categories', value: 42 })).toBe('/fr/quote')
    expect(resolve(null)).toBe('/fr/quote')
  })

  it('hides demo pages unless demo content is shown', () => {
    expect(resolve(category({ isDemo: true }))).toBe('/fr/quote')
    expect(resolve(category({ isDemo: true }), true)).toBe('/fr/catalogue/flyers')
  })

  it('falls back when the page is not translated', () => {
    expect(resolve(category({ slug: null }))).toBe('/fr/quote')
    expect(resolve(category({ title: null }))).toBe('/fr/quote')
  })

  it('waits for an article release date', () => {
    expect(resolve(article('2026-12-24T00:00:00Z'))).toBe('/fr/quote')
    expect(resolve(article(null))).toBe('/fr/quote')
  })

  it('lets staff previews reach drafts and future articles', () => {
    const preview = (reference: Parameters<typeof resolveDestination>[1]) =>
      hrefOrFallback(resolveDestination('fr', reference, { mode: 'preview' }), '/fr/quote', NOW)
    expect(preview(category({ _status: 'draft', visibility: 'hidden' }))).toBe(
      '/fr/catalogue/flyers',
    )
    expect(preview(article('2026-12-24T00:00:00Z'))).toBe('/fr/news/guide')
    expect(preview(category({ slug: null }))).toBe('/fr/quote')
  })
})
