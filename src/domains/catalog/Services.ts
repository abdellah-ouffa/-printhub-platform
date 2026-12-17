import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { slugField } from '@/domains/publishing/slug'
import { SERVICE_PROJECTS } from './serviceProjects'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const Services = editorialCollection({
  slug: 'services',
  labels: COLLECTION_LABELS.services,
  titleField: 'title',
  group: ADMIN_GROUPS.catalog,
  orderable: true,
  fields: [
    { name: 'title', label: 'Nom', type: 'text', required: true, localized: true },
    slugField,
    {
      name: 'summary',
      label: 'Résumé',
      type: 'textarea',
      required: true,
      localized: true,
      maxLength: 180,
    },
    {
      name: 'image',
      label: 'Image principale',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'Révélée comme une impression au survol du service. Format paysage 4:3 conseillé.',
      },
    },
    {
      name: 'secondImage',
      label: 'Deuxième image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Facultative. Affichée sur la page du service, après le texte.' },
    },
    {
      name: 'projects',
      label: 'Projets concernés',
      type: 'select',
      hasMany: true,
      options: SERVICE_PROJECTS.map(({ value, label }) => ({ value, label })),
      admin: {
        description: 'Le service est mis en avant quand un visiteur choisit l’un de ces projets.',
      },
    },
    {
      name: 'highlights',
      label: 'Produits phares',
      type: 'array',
      maxRows: 6,
      labels: { singular: 'Produit', plural: 'Produits' },
      admin: {
        description:
          'Affichés en pastilles sous le service. Sans catégorie liée, la pastille mène au produit du menu portant le même nom, s’il existe.',
      },
      fields: [
        {
          name: 'label',
          label: 'Nom',
          type: 'text',
          required: true,
          localized: true,
          maxLength: 40,
        },
        {
          name: 'category',
          label: 'Catégorie liée',
          type: 'relationship',
          relationTo: 'categories',
        },
      ],
    },
    { name: 'body', label: 'Présentation détaillée', type: 'richText', localized: true },
  ],
})
