import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { MENU_ICONS } from '@/domains/navigation/menuIcons'

export const DEMO_DIRECTORY = path.resolve(process.cwd(), 'demo-content')

const localizedText = z.object({ fr: z.string(), ar: z.string(), en: z.string() })
export type LocalizedText = z.infer<typeof localizedText>

const pageReference = z.object({
  collection: z.enum(['categories', 'services']),
  key: z.string(),
})

const menuItem = z.object({
  label: localizedText,
  description: localizedText,
  badge: localizedText.optional(),
  image: z.string(),
  page: pageReference.optional(),
})

const offer = z.object({
  key: z.string(),
  title: localizedText,
  badge: localizedText,
  description: localizedText,
  image: z.string(),
  page: pageReference.optional(),
})
export type OfferContent = z.infer<typeof offer>

const menuFamily = z.object({
  title: localizedText,
  icon: z.enum(MENU_ICONS.map(({ value }) => value)),
  image: z.string(),
  groups: z.array(z.object({ title: localizedText, items: z.array(menuItem) })),
})
export type MenuFamilyContent = z.infer<typeof menuFamily>

const datasetSchema = z.object({
  menu: z.array(menuFamily),
  offers: z.array(offer),
  media: z.array(
    z.object({
      key: z.string(),
      file: z.string(),
      alt: localizedText,
      focalX: z.number(),
      focalY: z.number(),
      reviewNotes: z.string(),
    }),
  ),
  categories: z.array(
    z.object({
      key: z.string(),
      title: localizedText,
      description: localizedText,
      service: z.string(),
      gallery: z.array(z.string()),
    }),
  ),
  campaigns: z.array(
    z.object({
      key: z.string(),
      type: z.enum(['collection', 'service', 'news', 'promotion']),
      status: z.enum(['published', 'draft']),
      title: localizedText,
      shortLabel: localizedText,
      kicker: localizedText,
      description: localizedText,
      ctaLabel: localizedText,
      destination: z.object({
        kind: z.enum(['collection', 'quote', 'catalogue']),
        slug: z.string().optional(),
      }),
      image: z.string(),
    }),
  ),
  clients: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      label: localizedText,
      logo: z.string(),
      opticalScale: z.number(),
      featured: z.boolean(),
      website: z.string().nullish(),
    }),
  ),
})

export type Dataset = z.infer<typeof datasetSchema>

export async function readDataset(): Promise<Dataset> {
  const source = await readFile(path.join(DEMO_DIRECTORY, 'dataset.json'), 'utf8')
  return datasetSchema.parse(JSON.parse(source))
}
