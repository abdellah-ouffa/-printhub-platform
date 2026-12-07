import { describe, expect, it } from 'vitest'
import { isMissingApprovedConditions } from '@/domains/campaigns/campaignRules'
import { isMissingClientApproval } from '@/domains/clients/clientApproval'
import { isSecureWebsite } from '@/domains/clients/websiteValidation'
import { hasRole } from '@/domains/identity/access'
import { createSlug } from '@/domains/publishing/slug'

describe('publishing rules', () => {
  it('requires approved conditions for a published promotion only', () => {
    const promotion = { type: 'promotion', status: 'published' }
    expect(isMissingApprovedConditions(promotion)).toBe(true)
    expect(isMissingApprovedConditions({ ...promotion, conditions: '10 %' })).toBe(true)
    expect(
      isMissingApprovedConditions({ ...promotion, conditions: '10 %', conditionsApproved: true }),
    ).toBe(false)
    expect(isMissingApprovedConditions({ ...promotion, status: 'draft' })).toBe(false)
  })

  it('requires approval before a real client is published', () => {
    expect(isMissingClientApproval({ status: 'published' })).toBe(true)
    expect(isMissingClientApproval({ status: 'published', approved: true })).toBe(false)
    expect(isMissingClientApproval({ status: 'published', isDemo: true })).toBe(false)
  })

  it('accepts only https websites', () => {
    expect(isSecureWebsite('https://example.com')).toBe(true)
    expect(isSecureWebsite('http://example.com')).toBe(false)
    expect(isSecureWebsite('javascript:alert(1)')).toBe(false)
  })

  it('denies visitors every staff role', () => {
    expect(hasRole({ user: null }, 'admin', 'editor', 'sales')).toBe(false)
  })
})

describe('page addresses', () => {
  it.each([
    ['Étiquettes & Café', 'etiquettes-cafe'],
    ['أكياس ورقية', 'اكياس-ورقية'],
    ['  --  ', ''],
  ])('turns %s into %s', (title, slug) => {
    expect(createSlug(title)).toBe(slug)
  })
})
