import type { Field } from 'payload'
import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { MENU_ICONS } from './menuIcons'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

const itemFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'label', label: 'Produit', type: 'text', required: true, localized: true },
      {
        name: 'badge',
        label: 'Étiquette (facultatif)',
        type: 'text',
        localized: true,
        maxLength: 16,
        admin: { description: 'Par exemple « Nouveau ».' },
      },
    ],
  },
  {
    name: 'description',
    label: 'Description courte',
    type: 'textarea',
    localized: true,
    maxLength: 140,
    admin: { description: 'Affichée avec l’image au survol, et sous le nom sur mobile.' },
  },
  {
    name: 'image',
    label: 'Image affichée au survol',
    type: 'upload',
    relationTo: 'media',
    admin: {
      description:
        'Tous les formats conviennent : l’image n’est jamais rognée. Sans image, celle de la catégorie est affichée.',
    },
  },
  {
    name: 'page',
    label: 'Page ouverte au clic',
    type: 'relationship',
    relationTo: ['categories', 'services'],
    admin: { description: 'Sans page, le lien ouvre la demande de devis.' },
  },
]

export const ProductFamilies = editorialCollection({
  slug: 'product-families',
  labels: COLLECTION_LABELS.productFamilies,
  titleField: 'title',
  group: ADMIN_GROUPS.catalog,
  orderable: true,
  fields: [
    {
      name: 'title',
      label: 'Nom dans la barre',
      type: 'text',
      required: true,
      localized: true,
      admin: { description: 'Court de préférence. Glissez les lignes de la liste pour l’ordre.' },
    },
    {
      name: 'icon',
      label: 'Icône',
      type: 'select',
      options: [...MENU_ICONS],
      admin: { description: 'Affichée au-dessus du nom. Facultative.' },
    },
    {
      name: 'image',
      label: 'Image de la catégorie',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: { description: 'Affichée à l’ouverture, avant le survol d’un produit.' },
    },
    {
      name: 'groups',
      label: 'Colonnes',
      type: 'array',
      dbName: 'family_groups',
      labels: { singular: 'Colonne', plural: 'Colonnes' },
      fields: [
        { name: 'title', label: 'Titre', type: 'text', required: true, localized: true },
        {
          name: 'items',
          label: 'Produits',
          type: 'array',
          dbName: 'family_items',
          labels: { singular: 'Produit', plural: 'Produits' },
          fields: itemFields,
        },
      ],
    },
  ],
})
