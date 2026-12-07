import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import { pageHref } from '@/domains/publishing/pageHref'
import { listFilter, type ContentMode } from '@/domains/publishing/publicFilter'
import { isScheduledNow, type Schedule } from '@/domains/publishing/schedule'
import type { Offer } from '@/payload-types'
import { publicClaims } from './offerRules'

const MAX_LISTED = 24

export type OfferCard = Schedule & {
  id: number
  title: string
  badge: string | null
  description: string | null
  price: string | null
  conditions: string | null
  href: string
  image: ImageView
}

function toCard(locale: Locale, mode: ContentMode, offer: Offer): OfferCard[] {
  const image = toImageView(offer.image)
  if (!offer.title || !image) return []
  return [
    {
      id: offer.id,
      title: offer.title,
      ...publicClaims(offer),
      description: offer.description || null,
      href: pageHref(locale, offer.page, mode),
      image,
      startsAt: offer.startsAt ?? null,
      endsAt: offer.endsAt ?? null,
    },
  ]
}

const loadOffers = contentQuery(async ({ payload, mode }, locale: Locale): Promise<OfferCard[]> => {
  const { docs } = await payload.find({
    collection: 'offers',
    locale,
    where: listFilter(mode),
    draft: mode === 'preview',
    sort: '_order',
    limit: MAX_LISTED,
    depth: 1,
  })
  return docs.flatMap((offer) => toCard(locale, mode, offer))
})

export async function listActiveOffers(locale: Locale): Promise<OfferCard[]> {
  const now = new Date()
  return (await loadOffers(locale)).filter((offer) => isScheduledNow(offer, now))
}
