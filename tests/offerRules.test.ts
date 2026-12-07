import { describe, expect, it } from 'vitest'
import { hasCommercialClaim, needsApproval, publicClaims } from '@/domains/offers/offerRules'

describe('offer approval', () => {
  it('treats prices, conditions and figures in badges as commercial claims', () => {
    expect(hasCommercialClaim({ price: 'Dès 399 DH' })).toBe(true)
    expect(hasCommercialClaim({ conditions: 'Hors pose' })).toBe(true)
    expect(hasCommercialClaim({ badge: '−20 %' })).toBe(true)
    expect(hasCommercialClaim({ badge: 'Nouveau', price: '  ' })).toBe(false)
  })

  it('requires approval only when a claim is made', () => {
    expect(needsApproval({ price: '399 DH' })).toBe(true)
    expect(needsApproval({ price: '399 DH', claimsApproved: true })).toBe(false)
    expect(needsApproval({ badge: 'Promo' })).toBe(false)
  })

  it('requires approval for Arabic and other localized discount figures', () => {
    for (const badge of ['−٢٠٪', 'خصم ۲۰', '−２０％']) {
      expect(needsApproval({ badge })).toBe(true)
      expect(publicClaims({ badge }).badge).toBeNull()
      expect(publicClaims({ badge, claimsApproved: true }).badge).toBe(badge)
    }
  })

  it('never shows unapproved claims publicly', () => {
    expect(publicClaims({ badge: '−20 %', price: '399 DH', conditions: 'Hors pose' })).toEqual({
      badge: null,
      price: null,
      conditions: null,
    })
    expect(publicClaims({ badge: 'Promo', price: '399 DH' })).toEqual({
      badge: 'Promo',
      price: null,
      conditions: null,
    })
    expect(
      publicClaims({
        badge: '−20 %',
        price: '399 DH',
        conditions: 'Hors pose',
        claimsApproved: true,
      }),
    ).toEqual({ badge: '−20 %', price: '399 DH', conditions: 'Hors pose' })
  })
})
