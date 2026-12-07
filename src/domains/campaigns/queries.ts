import { sitePath } from '@/config/routes'
import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import {
  hrefOrFallback,
  isAvailable,
  resolveDestination,
  type Destination,
} from '@/domains/publishing/destination'
import { listFilter, type ContentMode } from '@/domains/publishing/publicFilter'
import { isScheduledNow, type Schedule } from '@/domains/publishing/schedule'
import type { Campaign } from '@/payload-types'

const MAX_LISTED = 12

export type CampaignSlide = Schedule & {
  id: number
  title: string
  shortLabel: string
  kicker: string
  description: string
  ctaLabel: string
  href: string
  image: ImageView
  mobileImage: ImageView
  offerConditions: string | null
}
export type AnnouncementView = Schedule & { id: number; message: string; href: string | null }

type StoredSlide = Omit<CampaignSlide, 'href'> & { destination: Destination; fallback: string }
type StoredAnnouncement = Omit<AnnouncementView, 'href'> & { destination: Destination | null }

function campaignDestination(
  locale: Locale,
  { kind, page }: Campaign['destination'],
  mode: ContentMode,
): Destination | null {
  if (kind === 'catalogue') return { href: sitePath(locale, 'catalogue'), availableFrom: null }
  if (kind === 'page') return resolveDestination(locale, page, { mode })
  return null
}

function toSlide(campaign: Campaign, locale: Locale, mode: ContentMode): StoredSlide[] {
  const fallback = sitePath(locale, 'quote')
  const rtlImage = locale === 'ar' ? toImageView(campaign.rtlImage) : null
  const image = rtlImage ?? toImageView(campaign.image)
  if (!campaign.title || !image) return []
  return [
    {
      id: campaign.id,
      title: campaign.title,
      shortLabel: campaign.shortLabel ?? campaign.title,
      kicker: campaign.kicker ?? '',
      description: campaign.description ?? '',
      ctaLabel: campaign.ctaLabel ?? '',
      destination: campaignDestination(locale, campaign.destination, mode) ?? {
        href: fallback,
        availableFrom: null,
      },
      fallback,
      image,
      mobileImage: toImageView(campaign.mobileImage) ?? image,
      offerConditions: campaign.offerConditionsApproved ? (campaign.offerConditions ?? null) : null,
      startsAt: campaign.startsAt ?? null,
      endsAt: campaign.endsAt ?? null,
    },
  ]
}

const loadCampaigns = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<StoredSlide[]> => {
    const { docs } = await payload.find({
      collection: 'campaigns',
      locale,
      where: {
        and: [
          listFilter(mode),
          {
            or: [
              { endsAt: { exists: false } },
              { endsAt: { greater_than: new Date().toISOString() } },
            ],
          },
        ],
      },
      draft: mode === 'preview',
      sort: '_order',
      limit: MAX_LISTED,
      depth: 2,
    })
    return docs.flatMap((campaign) => toSlide(campaign, locale, mode))
  },
)

const loadAnnouncements = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<StoredAnnouncement[]> => {
    const { docs } = await payload.find({
      collection: 'announcements',
      locale,
      where: listFilter(mode),
      draft: mode === 'preview',
      sort: '_order',
      limit: MAX_LISTED,
      depth: 1,
    })
    return docs.flatMap(({ id, message, article, startsAt, endsAt }) => {
      if (!message) return []
      const destination = resolveDestination(
        locale,
        article ? { relationTo: 'articles', value: article } : null,
        { mode },
      )
      return [{ id, message, destination, startsAt: startsAt ?? null, endsAt: endsAt ?? null }]
    })
  },
)

export async function listActiveCampaigns(locale: Locale): Promise<CampaignSlide[]> {
  const now = new Date()
  return (await loadCampaigns(locale))
    .filter((campaign) => isScheduledNow(campaign, now))
    .map(({ destination, fallback, ...slide }) => ({
      ...slide,
      href: hrefOrFallback(destination, fallback, now),
    }))
}

export async function findActiveAnnouncement(locale: Locale): Promise<AnnouncementView | null> {
  const now = new Date()
  const announcements = await loadAnnouncements(locale)
  const active = announcements.find((announcement) => isScheduledNow(announcement, now))
  if (!active) return null
  const { destination, ...announcement } = active
  return { ...announcement, href: isAvailable(destination, now) ? destination.href : null }
}
