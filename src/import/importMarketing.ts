import type { Payload } from 'payload'
import type { Dataset } from './dataset'
import { findImportedId, inEachTranslation, requireId, type Ids } from './importContext'

type CampaignSource = Dataset['campaigns'][number]

function campaignDestination({ destination }: CampaignSource, categories: Ids) {
  if (destination.kind !== 'collection' || !destination.slug) {
    return { kind: destination.kind === 'catalogue' ? ('catalogue' as const) : ('quote' as const) }
  }
  const value = requireId(categories, destination.slug)
  return { kind: 'page' as const, page: { relationTo: 'categories' as const, value } }
}

export async function importCampaigns(
  payload: Payload,
  campaigns: Dataset['campaigns'],
  media: Ids,
  categories: Ids,
): Promise<void> {
  for (const campaign of campaigns) {
    const lookup = { collection: 'campaigns', field: 'title', value: campaign.title.fr } as const
    if ((await findImportedId(payload, lookup)) !== null) continue
    const content = (locale: 'fr' | 'ar' | 'en') => ({
      title: campaign.title[locale],
      shortLabel: campaign.shortLabel[locale],
      kicker: campaign.kicker[locale],
      description: campaign.description[locale],
      ctaLabel: campaign.ctaLabel[locale],
      _status: campaign.status,
    })
    const draft = campaign.status === 'draft'
    const { id } = await payload.create({
      collection: 'campaigns',
      locale: 'fr',
      draft,
      data: {
        ...content('fr'),
        type: campaign.type,
        destination: campaignDestination(campaign, categories),
        image: requireId(media, campaign.image),
        visibility: 'visible',
        isDemo: true,
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'campaigns',
        id,
        locale,
        draft,
        data: content(locale),
      }),
    )
  }
}

export async function importClients(
  payload: Payload,
  clients: Dataset['clients'],
  media: Ids,
): Promise<void> {
  for (const client of clients) {
    const lookup = {
      collection: 'client-references',
      field: 'companyName',
      value: client.name,
    } as const
    if ((await findImportedId(payload, lookup)) !== null) continue
    const { id } = await payload.create({
      collection: 'client-references',
      locale: 'fr',
      data: {
        companyName: client.name,
        accessibleLabel: client.label.fr,
        logo: requireId(media, client.logo),
        opticalScale: client.opticalScale,
        featured: client.featured,
        website: client.website,
        internalNotes: 'Logo de démonstration — à remplacer. Entreprise fictive.',
        visibility: 'visible',
        isDemo: true,
        _status: 'published',
      },
    })
    await inEachTranslation((locale) =>
      payload.update({
        collection: 'client-references',
        id,
        locale,
        data: { accessibleLabel: client.label[locale], _status: 'published' },
      }),
    )
  }
}
