import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import type { BusinessSetting } from '@/payload-types'

type SocialNetwork = NonNullable<BusinessSetting['socialLinks']>[number]['network']

export type BusinessView = {
  tagline: string
  address: string
  openingHours: string
  email: string
  phones: { label: string; number: string }[]
  coordinates: { latitude: number; longitude: number } | null
  directionsUrl: string | null
  placeUrl: string | null
  map: ImageView | null
  socialLinks: { network: SocialNetwork; url: string }[]
}

export const getBusiness = contentQuery(
  async ({ payload }, locale: Locale): Promise<BusinessView> => {
    const settings = await payload.findGlobal({ slug: 'business-settings', locale, depth: 1 })
    const { latitude, longitude } = settings
    const hasCoordinates = typeof latitude === 'number' && typeof longitude === 'number'
    return {
      tagline: settings.tagline ?? '',
      address: settings.address ?? '',
      openingHours: settings.openingHours ?? '',
      email: settings.email ?? '',
      phones: (settings.phones ?? []).map(({ label, number }) => ({ label: label ?? '', number })),
      coordinates: hasCoordinates ? { latitude, longitude } : null,
      directionsUrl: settings.directionsUrl ?? null,
      placeUrl: settings.placeUrl ?? null,
      map: toImageView(settings.mapImage),
      socialLinks: (settings.socialLinks ?? []).map(({ network, url }) => ({ network, url })),
    }
  },
)
