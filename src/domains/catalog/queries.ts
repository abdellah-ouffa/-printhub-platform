import type { Where } from 'payload'
import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import { loadLocalizedSlugs, type LocalizedSlugs } from '@/domains/publishing/localizedSlugs'
import { detailFilter, listFilter } from '@/domains/publishing/publicFilter'
import type { Category, Service } from '@/payload-types'
import type { ServiceProject } from './serviceProjects'

const MAX_LISTED = 200

export type GalleryItem = { id: number; image: ImageView }
export type CategoryCard = {
  id: number
  slug: string
  title: string
  summary: string
  serviceId: number | null
  cover: ImageView | null
  presentations: { id: number; label: string; thumbnail: string }[]
}
export type CategoryPage = CategoryCard & {
  gallery: GalleryItem[]
  body: Category['body']
  slugs: LocalizedSlugs
}
export type ServiceHighlight = { label: string; categoryId: number | null }
export type ServiceCard = {
  id: number
  slug: string
  title: string
  summary: string
  image: ImageView | null
  projects: ServiceProject[]
  highlights: ServiceHighlight[]
}
export type ServicePage = ServiceCard & {
  body: Service['body']
  secondImage: ImageView | null
  slugs: LocalizedSlugs
}

function idOf(reference: number | { id: number } | null | undefined): number | null {
  return typeof reference === 'object' && reference ? reference.id : (reference ?? null)
}

function toGallery(rows: Category['gallery']): GalleryItem[] {
  return (rows ?? []).flatMap(({ image, caption }) => {
    const view = toImageView(image)
    const id = idOf(image)
    return view && id ? [{ id, image: { ...view, caption: caption || view.caption } }] : []
  })
}

function toCategoryCard(category: Category): CategoryCard[] {
  const { id, slug, title, summary, service } = category
  if (!slug || !title) return []
  const gallery = toGallery(category.gallery)
  return [
    {
      id,
      slug,
      title,
      summary: summary ?? '',
      serviceId: idOf(service),
      cover: gallery[0]?.image ?? null,
      presentations: gallery.map((item) => ({
        id: item.id,
        label: item.image.alt,
        thumbnail: item.image.thumbnail,
      })),
    },
  ]
}

function toServiceCard(service: Service): ServiceCard[] {
  const { id, slug, title, summary, image, projects, highlights } = service
  if (!slug || !title) return []
  return [
    {
      id,
      slug,
      title,
      summary: summary ?? '',
      image: toImageView(image),
      projects: projects ?? [],
      highlights: (highlights ?? []).flatMap(({ label, category }) =>
        label ? [{ label, categoryId: idOf(category) }] : [],
      ),
    },
  ]
}

const bySlug = (slug: string, visible: Where): Where => ({
  and: [{ slug: { equals: slug } }, visible],
})

export const listCategories = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<CategoryCard[]> => {
    const { docs } = await payload.find({
      collection: 'categories',
      locale,
      where: listFilter(mode),
      draft: mode === 'preview',
      sort: '_order',
      limit: MAX_LISTED,
      depth: 1,
    })
    return docs.flatMap(toCategoryCard)
  },
)

export const getCategory = contentQuery(
  async ({ payload, mode }, locale: Locale, slug: string): Promise<CategoryPage | null> => {
    const { docs } = await payload.find({
      collection: 'categories',
      locale,
      where: bySlug(slug, detailFilter(mode)),
      draft: mode === 'preview',
      limit: 1,
      depth: 1,
    })
    const category = docs[0]
    const card = category ? toCategoryCard(category)[0] : undefined
    if (!category || !card) return null
    return {
      ...card,
      gallery: toGallery(category.gallery),
      body: category.body,
      slugs: await loadLocalizedSlugs(payload, mode, 'categories', category.id),
    }
  },
)

export const listServices = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<ServiceCard[]> => {
    const { docs } = await payload.find({
      collection: 'services',
      locale,
      where: listFilter(mode),
      draft: mode === 'preview',
      sort: '_order',
      limit: MAX_LISTED,
      depth: 1,
    })
    return docs.flatMap(toServiceCard)
  },
)

export const getService = contentQuery(
  async ({ payload, mode }, locale: Locale, slug: string): Promise<ServicePage | null> => {
    const { docs } = await payload.find({
      collection: 'services',
      locale,
      where: bySlug(slug, detailFilter(mode)),
      draft: mode === 'preview',
      limit: 1,
      depth: 1,
    })
    const service = docs[0]
    const card = service ? toServiceCard(service)[0] : undefined
    if (!service || !card) return null
    return {
      ...card,
      body: service.body,
      secondImage: toImageView(service.secondImage),
      slugs: await loadLocalizedSlugs(payload, mode, 'services', service.id),
    }
  },
)
