import { describe, expect, it } from 'vitest'
import { fitsService, type QuoteOption } from '@/components/enquiries/useQuoteSelection'

const product = (serviceId: number | null): QuoteOption => ({
  id: 7,
  title: 'Flyers',
  serviceId,
  thumbnail: null,
  presentations: [],
})

describe('quote product filtering', () => {
  it('lists every product while no project type is chosen', () => {
    expect(fitsService(product(3), null)).toBe(true)
    expect(fitsService(product(null), null)).toBe(true)
  })

  it('keeps only products of the chosen project type', () => {
    expect(fitsService(product(3), 3)).toBe(true)
    expect(fitsService(product(3), 4)).toBe(false)
  })

  it('keeps products that belong to no project type', () => {
    expect(fitsService(product(null), 4)).toBe(true)
  })
})
