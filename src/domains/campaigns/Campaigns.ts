import type { Field } from 'payload'
import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { requireOrderedSchedule, scheduleFields } from '@/domains/publishing/scheduleFields'
import { requireApprovedOffer } from './campaignRules'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

function requireChosenPage(
  value: unknown,
  { siblingData }: { siblingData: unknown },
): true | string {
  const kind =
    typeof siblingData === 'object' && siblingData && 'kind' in siblingData
      ? siblingData.kind
      : null
  return kind !== 'page' || Boolean(value) || 'Choisissez la page de destination.'
}

const destinationFields: Field = {
  name: 'destination',
  label: 'Destination du bouton',
  type: 'group',
  fields: [
    {
      name: 'kind',
      label: 'Type',
      type: 'select',
      required: true,
      defaultValue: 'quote',
      options: [
        { label: 'Demande de devis', value: 'quote' },
        { label: 'Catalogue', value: 'catalogue' },
        { label: 'Page précise', value: 'page' },
      ],
    },
    {
      name: 'page',
      label: 'Page',
      type: 'relationship',
      relationTo: ['categories', 'services', 'articles'],
      admin: { condition: (_data, siblingData) => siblingData?.kind === 'page' },
      validate: requireChosenPage,
    },
  ],
}

const offerFields: Field[] = [
  {
    name: 'offerConditions',
    label: 'Conditions de l’offre',
    type: 'textarea',
    localized: true,
    admin: { condition: (data) => data.type === 'promotion' },
  },
  {
    name: 'offerConditionsApproved',
    label: 'Conditions approuvées par PrintHub',
    type: 'checkbox',
    defaultValue: false,
    admin: { condition: (data) => data.type === 'promotion' },
  },
]

export const Campaigns = editorialCollection({
  slug: 'campaigns',
  labels: COLLECTION_LABELS.campaigns,
  titleField: 'title',
  group: ADMIN_GROUPS.marketing,
  orderable: true,
  defaultColumns: ['title', 'type', '_status', 'visibility', 'startsAt', 'endsAt'],
  beforeChange: [requireOrderedSchedule, requireApprovedOffer],
  fields: [
    {
      name: 'type',
      label: 'Type',
      type: 'select',
      required: true,
      defaultValue: 'collection',
      options: [
        { label: 'Collection', value: 'collection' },
        { label: 'Service', value: 'service' },
        { label: 'Actualité', value: 'news' },
        { label: 'Promotion', value: 'promotion' },
      ],
    },
    { name: 'title', label: 'Titre', type: 'text', required: true, localized: true },
    { name: 'shortLabel', label: 'Libellé court', type: 'text', required: true, localized: true },
    { name: 'kicker', label: 'Surtitre', type: 'text', localized: true },
    { name: 'description', label: 'Texte', type: 'textarea', required: true, localized: true },
    { name: 'ctaLabel', label: 'Texte du bouton', type: 'text', required: true, localized: true },
    destinationFields,
    { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', required: true },
    { name: 'mobileImage', label: 'Image mobile', type: 'upload', relationTo: 'media' },
    { name: 'rtlImage', label: 'Image pour l’arabe', type: 'upload', relationTo: 'media' },
    ...offerFields,
    ...scheduleFields(),
  ],
})
