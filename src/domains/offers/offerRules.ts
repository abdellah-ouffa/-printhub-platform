import { APIError, type CollectionBeforeChangeHook } from 'payload'

type OfferClaims = {
  badge?: string | null
  price?: string | null
  conditions?: string | null
  claimsApproved?: boolean | null
}

const DISCOUNT_BADGE = /[\p{N}%٪]/u

export const isDiscountBadge = (badge?: string | null): boolean =>
  Boolean(badge && DISCOUNT_BADGE.test(badge))

export function hasCommercialClaim({ badge, price, conditions }: OfferClaims): boolean {
  return Boolean(price?.trim() || conditions?.trim() || isDiscountBadge(badge))
}

export function needsApproval(offer: OfferClaims): boolean {
  return hasCommercialClaim(offer) && !offer.claimsApproved
}

export function publicClaims(offer: OfferClaims): Required<Omit<OfferClaims, 'claimsApproved'>> {
  const isApproved = Boolean(offer.claimsApproved)
  return {
    badge: offer.badge && (isApproved || !isDiscountBadge(offer.badge)) ? offer.badge : null,
    price: isApproved ? offer.price?.trim() || null : null,
    conditions: isApproved ? offer.conditions?.trim() || null : null,
  }
}

export const requireApprovedClaims: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const merged = { ...originalDoc, ...data }
  if (merged._status === 'published' && needsApproval(merged)) {
    throw new APIError(
      'Un prix, une remise ou des conditions ne peuvent être publiés sans approbation de PrintHub.',
      400,
      undefined,
      true,
    )
  }
  return data
}
