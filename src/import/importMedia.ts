import path from 'node:path'
import type { Payload } from 'payload'
import { DEMO_DIRECTORY, type Dataset } from './dataset'
import { findImportedId, inEachTranslation, type Ids } from './importContext'

const APPROVED_BRAND_IMAGE = /^(hero-|method-|product-)/

export async function importMedia(payload: Payload, media: Dataset['media']): Promise<Ids> {
  const ids = new Map<string, number>()
  for (const entry of media) {
    const existing = await findImportedId(payload, {
      collection: 'media',
      field: 'filename',
      value: entry.file,
    })
    if (existing !== null) {
      ids.set(entry.key, existing)
      continue
    }
    const { id } = await payload.create({
      collection: 'media',
      locale: 'fr',
      data: {
        alt: entry.alt.fr,
        focalX: entry.focalX,
        focalY: entry.focalY,
        reviewNotes: entry.reviewNotes,
        isDemo: !APPROVED_BRAND_IMAGE.test(entry.key),
      },
      filePath: path.join(DEMO_DIRECTORY, 'images', entry.file),
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'media',
        id,
        locale,
        data: { alt: entry.alt[locale] },
      }),
    )
    ids.set(entry.key, id)
  }
  return ids
}
