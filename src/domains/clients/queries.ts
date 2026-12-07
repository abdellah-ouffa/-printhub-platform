import type { Where } from 'payload'
import type { Locale } from '@/config/locales'
import { toImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import { listFilter } from '@/domains/publishing/publicFilter'
import { fitLogo } from './logoSize'

const MAX_LISTED = 60

export type ClientLogo = {
  id: number
  label: string
  website: string | null
  src: string
  width: number
  height: number
  isDemo: boolean
}

export const listClientLogos = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<ClientLogo[]> => {
    const approved: Where = {
      or: [{ 'publicationApproval.approved': { equals: true } }, { isDemo: { equals: true } }],
    }
    const { docs } = await payload.find({
      collection: 'client-references',
      locale,
      where: { and: [listFilter(mode), approved] },
      draft: mode === 'preview',
      sort: ['-featured', '_order'],
      limit: MAX_LISTED,
      depth: 1,
      select: {
        companyName: true,
        accessibleLabel: true,
        logo: true,
        opticalScale: true,
        website: true,
        isDemo: true,
      },
    })
    return docs.flatMap((client) => {
      const logo = toImageView(client.logo)
      if (!logo) return []
      return [
        {
          id: client.id,
          label: client.accessibleLabel || client.companyName,
          website: client.website ?? null,
          src: logo.full,
          ...fitLogo(logo, client.opticalScale),
          isDemo: client.isDemo ?? false,
        },
      ]
    })
  },
)
