import type { Payload } from 'payload'
import type { Locale } from '@/config/locales'
import type { ProductFamily } from '@/payload-types'
import type { Dataset, MenuFamilyContent } from './dataset'
import { findImportedId, inEachTranslation, requireId, type Ids } from './importContext'
import { importMedia } from './importMedia'

type FamilyPage = { relationTo: 'categories' | 'services'; value: number }
type Pages = ReadonlyMap<string, FamilyPage>

const published = { _status: 'published' as const, isDemo: true }

const listItems = (menu: MenuFamilyContent[]) =>
  menu.flatMap(({ groups }) => groups.flatMap((group) => group.items))

function menuImageKeys(menu: MenuFamilyContent[]): Set<string> {
  return new Set([...menu, ...listItems(menu)].map(({ image }) => image))
}

async function findPages(payload: Payload, menu: MenuFamilyContent[]): Promise<Pages> {
  const pages = new Map<string, FamilyPage>()
  for (const { page } of listItems(menu)) {
    if (!page || pages.has(`${page.collection}/${page.key}`)) continue
    const { collection, key } = page
    const value = await findImportedId(payload, { collection, field: 'slug', value: key })
    if (value !== null) pages.set(`${collection}/${key}`, { relationTo: collection, value })
  }
  return pages
}

function toGroups(
  family: MenuFamilyContent,
  locale: Locale,
  { media, pages, saved }: { media: Ids; pages: Pages; saved?: ProductFamily['groups'] },
) {
  return family.groups.map((group, groupIndex) => ({
    id: saved?.[groupIndex]?.id,
    title: group.title[locale],
    items: group.items.map(({ label, description, badge, image, page }, itemIndex) => ({
      id: saved?.[groupIndex]?.items?.[itemIndex]?.id,
      label: label[locale],
      description: description[locale],
      badge: badge?.[locale],
      image: requireId(media, image),
      page: page && pages.get(`${page.collection}/${page.key}`),
    })),
  }))
}

export async function importProductMenu(payload: Payload, dataset: Dataset): Promise<void> {
  const { totalDocs } = await payload.count({ collection: 'product-families' })
  if (totalDocs > 0) return
  const keys = menuImageKeys(dataset.menu)
  const media = await importMedia(
    payload,
    dataset.media.filter(({ key }) => keys.has(key)),
  )
  const pages = await findPages(payload, dataset.menu)
  for (const family of dataset.menu) {
    const { id, groups: saved } = await payload.create({
      collection: 'product-families',
      locale: 'fr',
      data: {
        ...published,
        title: family.title.fr,
        icon: family.icon,
        image: requireId(media, family.image),
        groups: toGroups(family, 'fr', { media, pages }),
        visibility: 'visible',
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'product-families',
        id,
        locale,
        data: {
          ...published,
          title: family.title[locale],
          groups: toGroups(family, locale, { media, pages, saved }),
        },
      }),
    )
  }
}
