import type { Payload } from 'payload'
import type { Dataset } from './dataset'
import { findImportedId, inEachTranslation, requireId } from './importContext'
import { importMedia } from './importMedia'

const published = { _status: 'published' as const, isDemo: true }

export async function importOffers(payload: Payload, dataset: Dataset): Promise<void> {
  const { totalDocs } = await payload.count({ collection: 'offers' })
  if (totalDocs > 0) return
  const keys = new Set(dataset.offers.map(({ image }) => image))
  const media = await importMedia(
    payload,
    dataset.media.filter(({ key }) => keys.has(key)),
  )
  for (const offer of dataset.offers) {
    const pageId = offer.page
      ? await findImportedId(payload, {
          collection: offer.page.collection,
          field: 'slug',
          value: offer.page.key,
        })
      : null
    const page =
      offer.page && pageId !== null ? { relationTo: offer.page.collection, value: pageId } : null
    const { id } = await payload.create({
      collection: 'offers',
      locale: 'fr',
      data: {
        ...published,
        title: offer.title.fr,
        badge: offer.badge.fr,
        description: offer.description.fr,
        image: requireId(media, offer.image),
        page,
        visibility: 'visible',
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'offers',
        id,
        locale,
        data: {
          ...published,
          title: offer.title[locale],
          badge: offer.badge[locale],
          description: offer.description[locale],
        },
      }),
    )
  }
}
