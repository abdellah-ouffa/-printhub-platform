import type { Payload } from 'payload'
import type { Locale } from '@/config/locales'
import { HOMEPAGE_SECTIONS } from '@/domains/content/homepageSections'
import { HOMEPAGE } from './homepageContent'
import { inEachTranslation, requireId, type Ids } from './importContext'
import { SETTINGS } from './settingsContent'

type Row = { id?: string | null }
type TitledText = { title: string; text: string }

function withRowIds(texts: TitledText[], rows: Row[] | null | undefined) {
  return texts.map((text, index) => ({ ...text, id: rows?.[index]?.id }))
}

export async function importHomepage(payload: Payload, media: Ids): Promise<void> {
  const current = await payload.findGlobal({
    slug: 'homepage',
    locale: 'fr',
    draft: true,
    depth: 0,
  })
  if (current.hero?.title) return
  const image = (key: string) => requireId(media, key)

  const french = HOMEPAGE.fr
  const saved = await payload.updateGlobal({
    slug: 'homepage',
    locale: 'fr',
    data: {
      _status: 'published',
      sections: HOMEPAGE_SECTIONS.map((section) => ({ section, enabled: true })),
      ...french,
      hero: {
        ...french.hero,
        desktopImage: image('hero-desktop'),
        desktopImageRtl: image('hero-desktop-rtl'),
        mobileImage: image('hero-mobile'),
        mobileImageRtl: image('hero-mobile-rtl'),
      },
      method: { ...french.method, image: image('method-trifold-detail') },
    },
  })

  await inEachTranslation((locale) => {
    const content = HOMEPAGE[locale]
    return payload.updateGlobal({
      slug: 'homepage',
      locale,
      data: {
        _status: 'published',
        ...content,
        method: {
          ...content.method,
          steps: withRowIds(content.method.steps, saved.method?.steps),
          commitments: withRowIds(content.method.commitments, saved.method?.commitments),
        },
      },
    })
  })
}

export async function importBusinessSettings(payload: Payload): Promise<void> {
  const current = await payload.findGlobal({ slug: 'business-settings', locale: 'fr', depth: 0 })
  if (current.email) return
  const { shared, localized, phoneLabels } = SETTINGS
  const saved = await payload.updateGlobal({
    slug: 'business-settings',
    locale: 'fr',
    data: {
      ...shared,
      ...localized.fr,
      phones: shared.phones.map((phone, index) => ({ ...phone, label: phoneLabels.fr[index] })),
    },
  })
  await inEachTranslation((locale: Locale) =>
    payload.updateGlobal({
      slug: 'business-settings',
      locale,
      data: {
        ...localized[locale],
        phones: (saved.phones ?? []).map(({ id, number }, index) => ({
          id,
          number,
          label: phoneLabels[locale][index],
        })),
      },
    }),
  )
}
