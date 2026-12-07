import type { Payload } from 'payload'
import type { Dataset } from './dataset'
import { findImportedId, inEachTranslation, requireId, type Ids } from './importContext'
import { paragraphs } from './richText'
import { SERVICES } from './serviceContent'

const published = { _status: 'published' as const, isDemo: true }

type ServiceEntry = (typeof SERVICES)[number]

async function writeHighlights(payload: Payload, id: number, service: ServiceEntry) {
  const saved = await payload.update({
    collection: 'services',
    id,
    locale: 'fr',
    data: { highlights: service.highlights.map(({ label }) => ({ label: label.fr })) },
  })
  const rows = saved.highlights ?? []
  await inEachTranslation((locale) =>
    payload.update({
      collection: 'services',
      id,
      locale,
      data: {
        highlights: rows.map((row, index) => ({
          id: row.id,
          label: service.highlights[index]?.label[locale] ?? row.label,
        })),
      },
    }),
  )
}

async function refreshService(payload: Payload, id: number, service: ServiceEntry, media: Ids) {
  const current = await payload.findByID({
    collection: 'services',
    id,
    locale: 'fr',
    draft: true,
    depth: 0,
  })
  const imageId = typeof current.image === 'object' ? current.image?.id : current.image
  const previousId = service.previousImage ? media.get(service.previousImage) : undefined
  const data = {
    ...(imageId === previousId || !imageId ? { image: requireId(media, service.image) } : {}),
    ...(!current.secondImage && service.secondImage
      ? { secondImage: requireId(media, service.secondImage) }
      : {}),
    ...((current.projects ?? []).length === 0 ? { projects: service.projects } : {}),
  }
  if (Object.keys(data).length > 0) {
    await payload.update({ collection: 'services', id, locale: 'fr', data })
  }
  if ((current.highlights ?? []).length === 0) await writeHighlights(payload, id, service)
}

export async function importServices(payload: Payload, media: Ids): Promise<Ids> {
  const ids = new Map<string, number>()
  for (const service of SERVICES) {
    const existing = await findImportedId(payload, {
      collection: 'services',
      field: 'slug',
      value: service.key,
    })
    if (existing !== null) {
      await refreshService(payload, existing, service, media)
      ids.set(service.key, existing)
      continue
    }
    const content = (locale: 'fr' | 'ar' | 'en') => ({
      title: service.title[locale],
      slug: service.key,
      summary: service.summary[locale],
      body: paragraphs(service.summary[locale]),
      ...published,
    })
    const { id } = await payload.create({
      collection: 'services',
      locale: 'fr',
      data: {
        ...content('fr'),
        image: requireId(media, service.image),
        ...(service.secondImage ? { secondImage: requireId(media, service.secondImage) } : {}),
        projects: service.projects,
        visibility: 'visible',
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'services',
        id,
        locale,
        data: content(locale),
      }),
    )
    await writeHighlights(payload, id, service)
    ids.set(service.key, id)
  }
  return ids
}

export async function importCategories(
  payload: Payload,
  categories: Dataset['categories'],
  media: Ids,
  services: Ids,
): Promise<Ids> {
  const ids = new Map<string, number>()
  for (const category of categories) {
    const existing = await findImportedId(payload, {
      collection: 'categories',
      field: 'slug',
      value: category.key,
    })
    if (existing !== null) {
      ids.set(category.key, existing)
      continue
    }
    const content = (locale: 'fr' | 'ar' | 'en') => ({
      title: category.title[locale],
      slug: category.key,
      summary: category.description[locale],
      ...published,
    })
    const { id } = await payload.create({
      collection: 'categories',
      locale: 'fr',
      data: {
        ...content('fr'),
        visibility: 'visible',
        service: requireId(services, category.service),
        gallery: category.gallery.map((key) => ({ image: requireId(media, key) })),
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'categories',
        id,
        locale,
        data: content(locale),
      }),
    )
    ids.set(category.key, id)
  }
  return ids
}
