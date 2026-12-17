import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { requireOrderedSchedule, scheduleFields } from '@/domains/publishing/scheduleFields'
import { requireApprovedClaims } from './offerRules'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const Offers = editorialCollection({
  slug: 'offers',
  labels: COLLECTION_LABELS.offers,
  titleField: 'title',
  group: ADMIN_GROUPS.marketing,
  orderable: true,
  defaultColumns: ['title', 'badge', '_status', 'visibility', 'endsAt'],
  beforeChange: [requireOrderedSchedule, requireApprovedClaims],
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          label: 'Titre',
          type: 'text',
          required: true,
          localized: true,
          maxLength: 60,
        },
        {
          name: 'badge',
          label: 'Étiquette (facultatif)',
          type: 'text',
          localized: true,
          maxLength: 16,
          admin: { description: 'Par exemple « Promo », « Nouveau » ou « −20 % ».' },
        },
      ],
    },
    {
      name: 'description',
      label: 'Texte court',
      type: 'textarea',
      localized: true,
      maxLength: 140,
    },
    {
      name: 'price',
      label: 'Prix ou avantage (facultatif)',
      type: 'text',
      localized: true,
      maxLength: 40,
      admin: { description: 'Par exemple « Dès 399 DH · 500 ex. ». Vide : « Prix sur demande ».' },
    },
    {
      name: 'conditions',
      label: 'Conditions de l’offre (facultatif)',
      type: 'textarea',
      localized: true,
      maxLength: 200,
      admin: {
        description: 'Par exemple « Hors frais de pose. Dans la limite des stocks. »',
      },
    },
    {
      name: 'claimsApproved',
      label: 'Prix, remise et conditions approuvés par PrintHub',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          'Obligatoire pour publier un prix, des conditions ou une étiquette chiffrée (« −20 % »). Sans approbation, ils ne sont jamais affichés.',
      },
    },
    {
      name: 'image',
      label: 'Image',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: { description: 'Format paysage conseillé (4:3). L’image n’est jamais rognée.' },
    },
    {
      name: 'page',
      label: 'Page ouverte au clic',
      type: 'relationship',
      relationTo: ['categories', 'services'],
      admin: { description: 'Sans page, la carte ouvre la demande de devis.' },
    },
    ...scheduleFields(),
  ],
})
