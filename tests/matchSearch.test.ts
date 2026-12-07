import { describe, expect, it } from 'vitest'
import { matchSearch, normalizeSearch, type SearchEntry } from '@/domains/search/matchSearch'

const entry = (label: string, context = ''): SearchEntry => ({
  id: label,
  kind: 'product',
  label,
  context,
  href: '#',
  thumbnail: null,
})

describe('site search', () => {
  it('ignores accents, case and Arabic vowel marks', () => {
    expect(normalizeSearch('Dépliant Accordéon')).toBe('depliant accordeon')
    expect(normalizeSearch('مَطْوِيَّة')).toBe(normalizeSearch('مطوية'))
  })

  it('puts names that start with the query first', () => {
    const entries = [
      entry('Cartes de visite', 'Flyers'),
      entry('Flyers découpés'),
      entry('Kakémono'),
    ]
    expect(matchSearch(entries, 'fly').map(({ label }) => label)).toEqual([
      'Flyers découpés',
      'Cartes de visite',
    ])
  })

  it('needs every word to match', () => {
    const entries = [entry('Mugs personnalisés'), entry('T-shirts personnalisés')]
    expect(matchSearch(entries, 'perso mug')).toHaveLength(1)
    expect(matchSearch(entries, '  ')).toEqual([])
  })
})
