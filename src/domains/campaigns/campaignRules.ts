import { APIError, type CollectionBeforeChangeHook } from 'payload'

type OfferState = {
  type?: string | null
  status?: string | null
  conditions?: string | null
  conditionsApproved?: boolean | null
}

export function isMissingApprovedConditions(offer: OfferState): boolean {
  const isPublishedPromotion = offer.type === 'promotion' && offer.status === 'published'
  return isPublishedPromotion && !(offer.conditions?.trim() && offer.conditionsApproved)
}

export const requireApprovedOffer: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const merged = { ...originalDoc, ...data }
  const offer: OfferState = {
    type: merged.type,
    status: merged._status,
    conditions: merged.offerConditions,
    conditionsApproved: merged.offerConditionsApproved,
  }
  if (isMissingApprovedConditions(offer)) {
    throw new APIError(
      'Une promotion ne peut être publiée sans conditions renseignées et approuvées.',
      400,
      undefined,
      true,
    )
  }
  return data
}
