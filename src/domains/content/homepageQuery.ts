import type { Locale } from '@/config/locales'
import { toImageView, type ImageView } from '@/domains/media/imageView'
import { contentQuery } from '@/domains/publishing/contentQuery'
import type { Homepage } from '@/payload-types'
import { HOMEPAGE_SECTIONS, type HomepageSection } from './homepageSections'

export type Heading = {
  kicker: string
  title: string
  accent: string
  titleEnd: string
  intro: string
}
export type TitledText = { title: string; text: string }
export type HomepageView = {
  sections: HomepageSection[]
  hero: Heading & { note: string; desktop: ImageView | null; mobile: ImageView | null }
  services: Heading
  catalogue: Heading & { note: string; featuredIds: number[] }
  offers: Heading
  clients: Heading
  method: Heading & { image: ImageView | null; steps: TitledText[]; commitments: TitledText[] }
  news: Heading
  quote: Heading
  contact: Heading
}

type HeadingSource = { [Key in keyof Heading]?: string | null } | null | undefined
type TitledSource = { title?: string | null; text?: string | null }[] | null | undefined

function toHeading(source: HeadingSource): Heading {
  return {
    kicker: source?.kicker ?? '',
    title: source?.title ?? '',
    accent: source?.accent ?? '',
    titleEnd: source?.titleEnd ?? '',
    intro: source?.intro ?? '',
  }
}

function toTitledTexts(source: TitledSource): TitledText[] {
  return (source ?? []).flatMap(({ title, text }) => (title ? [{ title, text: text ?? '' }] : []))
}

function visibleSections(rows: Homepage['sections']): HomepageSection[] {
  if (!rows?.length) return [...HOMEPAGE_SECTIONS]
  const order = rows.map((row) => row.section)
  HOMEPAGE_SECTIONS.forEach((section, index) => {
    if (order.includes(section)) return
    const previous = HOMEPAGE_SECTIONS[index - 1]
    order.splice(previous ? order.indexOf(previous) + 1 : 0, 0, section)
  })
  const hidden = new Set(rows.filter((row) => row.enabled === false).map((row) => row.section))
  return order.filter((section) => !hidden.has(section))
}

function heroImages(hero: Homepage['hero'], locale: Locale) {
  const isArabic = locale === 'ar'
  const desktopRtl = isArabic ? toImageView(hero?.desktopImageRtl) : null
  const mobileRtl = isArabic ? toImageView(hero?.mobileImageRtl) : null
  return {
    desktop: desktopRtl ?? toImageView(hero?.desktopImage),
    mobile: mobileRtl ?? toImageView(hero?.mobileImage),
  }
}

export const getHomepage = contentQuery(
  async ({ payload, mode }, locale: Locale): Promise<HomepageView> => {
    const page = await payload.findGlobal({
      slug: 'homepage',
      locale,
      draft: mode === 'preview',
      depth: 1,
    })
    const featured = page.catalogue?.featured ?? []
    return {
      sections: visibleSections(page.sections),
      hero: {
        ...toHeading(page.hero),
        note: page.hero?.note ?? '',
        ...heroImages(page.hero, locale),
      },
      services: toHeading(page.services),
      catalogue: {
        ...toHeading(page.catalogue),
        note: page.catalogue?.note ?? '',
        featuredIds: featured.map((entry) => (typeof entry === 'object' ? entry.id : entry)),
      },
      offers: toHeading(page.offers),
      clients: toHeading(page.clients),
      method: {
        ...toHeading(page.method),
        image: toImageView(page.method?.image),
        steps: toTitledTexts(page.method?.steps),
        commitments: toTitledTexts(page.method?.commitments),
      },
      news: toHeading(page.news),
      quote: toHeading(page.quote),
      contact: toHeading(page.contact),
    }
  },
)
