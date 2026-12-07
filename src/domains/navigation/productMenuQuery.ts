import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import { pageHref } from '@/domains/publishing/pageHref'
import { listFilter, type ContentMode } from '@/domains/publishing/publicFilter'
import type { ProductFamily } from '@/payload-types'
import type { MenuIconName } from './menuIcons'

type FamilyGroup = NonNullable<ProductFamily['groups']>[number]
type FamilyItem = NonNullable<FamilyGroup['items']>[number]

export type MenuImage = Pick<ImageView, 'src' | 'srcSet' | 'thumbnail' | 'width' | 'height'>
export type MenuItem = {
  id: string
  label: string
  description: string | null
  badge: string | null
  href: string
  image: MenuImage | null
}
export type MenuGroup = { id: string; title: string; items: MenuItem[] }
export type MenuFamily = {
  id: number
  title: string
  icon: MenuIconName | null
  image: MenuImage | null
  groups: MenuGroup[]
}

function toMenuImage(reference: ProductFamily['image'] | FamilyItem['image']): MenuImage | null {
  const view = toImageView(reference)
  if (!view) return null
  const { src, srcSet, thumbnail, width, height } = view
  return { src, srcSet, thumbnail, width, height }
}

function toItem(locale: Locale, mode: ContentMode, item: FamilyItem): MenuItem[] {
  const { id, label, description, badge, image, page } = item
  if (!id || !label) return []
  return [
    {
      id,
      label,
      description: description || null,
      badge: badge || null,
      href: pageHref(locale, page, mode),
      image: toMenuImage(image),
    },
  ]
}

function toGroup(
  locale: Locale,
  mode: ContentMode,
  { id, title, items }: FamilyGroup,
): MenuGroup[] {
  const visible = (items ?? []).flatMap((item) => toItem(locale, mode, item))
  return id && title && visible.length > 0 ? [{ id, title, items: visible }] : []
}

function toFamily(
  locale: Locale,
  mode: ContentMode,
  { id, title, icon, image, groups }: ProductFamily,
): MenuFamily[] {
  const visible = (groups ?? []).flatMap((group) => toGroup(locale, mode, group))
  return title && visible.length > 0
    ? [{ id, title, icon: icon ?? null, image: toMenuImage(image), groups: visible }]
    : []
}

export const listMenuFamilies = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<MenuFamily[]> => {
    const { docs } = await payload.find({
      collection: 'product-families',
      locale,
      where: listFilter(mode),
      draft: mode === 'preview',
      sort: '_order',
      pagination: false,
      depth: 1,
    })
    return docs.flatMap((family) => toFamily(locale, mode, family))
  },
)
