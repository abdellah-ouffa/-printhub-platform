import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { slugField } from '@/domains/publishing/slug'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const Categories = editorialCollection({
  slug: 'categories',
  labels: COLLECTION_LABELS.categories,
  titleField: 'title',
  group: ADMIN_GROUPS.catalog,
  orderable: true,
  fields: [
    { name: 'title', label: 'Nom', type: 'text', required: true, localized: true },
    slugField,
    { name: 'summary', label: 'Résumé', type: 'textarea', required: true, localized: true },
    {
      name: 'service',
      label: 'Service associé',
      type: 'relationship',
      relationTo: 'services',
      admin: { description: 'Présélectionné dans la demande de devis.' },
    },
    {
      name: 'gallery',
      label: 'Galerie',
      type: 'array',
      labels: { singular: 'Présentation', plural: 'Présentations' },
      admin: {
        description: 'Glissez les lignes pour changer l’ordre. La première sert de couverture.',
      },
      fields: [
        { name: 'image', label: 'Image', type: 'upload', relationTo: 'media', required: true },
        { name: 'caption', label: 'Légende pour cette galerie', type: 'text', localized: true },
      ],
    },
    { name: 'body', label: 'Texte détaillé', type: 'richText', localized: true },
  ],
})
