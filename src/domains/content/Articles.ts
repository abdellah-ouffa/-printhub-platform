import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { slugField } from '@/domains/publishing/slug'
import { COLLECTION_LABELS } from '@/config/adminLabels'

export const Articles = editorialCollection({
  slug: 'articles',
  labels: COLLECTION_LABELS.articles,
  titleField: 'title',
  defaultColumns: ['title', 'publishedAt', '_status', 'visibility'],
  fields: [
    { name: 'title', label: 'Titre', type: 'text', required: true, localized: true },
    slugField,
    { name: 'excerpt', label: 'Résumé', type: 'textarea', required: true, localized: true },
    { name: 'cover', label: 'Image de couverture', type: 'upload', relationTo: 'media' },
    { name: 'body', label: 'Article', type: 'richText', localized: true },
    {
      name: 'publishedAt',
      label: 'Date affichée',
      type: 'date',
      required: true,
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        position: 'sidebar',
        description: 'Une date future retarde l’apparition de l’article publié.',
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
  ],
})
