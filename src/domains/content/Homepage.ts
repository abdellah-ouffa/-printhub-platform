import type { Field, GlobalConfig } from 'payload'
import { anyStaff, contentTeam } from '@/domains/identity/access'
import { previewUrl } from '@/domains/publishing/previewUrl'
import { refreshWebsiteAfterGlobal } from '@/domains/publishing/contentRevision'
import type { HomepageSection } from './homepageSections'
import { ADMIN_GROUPS, GLOBAL_LABELS } from '@/config/adminLabels'

const SECTION_LABELS: Record<HomepageSection, string> = {
  campaigns: 'Campagnes',
  services: 'Services',
  catalogue: 'Catalogue',
  offers: 'Supers promos',
  clients: 'Nos clients',
  method: 'Méthode et qualité',
  news: 'Actualités',
  quote: 'Demande de devis',
  contact: 'Contact',
}

const text = (name: string, label: string): Field => ({
  name,
  label,
  type: 'text',
  localized: true,
})
const longText = (name: string, label: string): Field => ({
  name,
  label,
  type: 'textarea',
  localized: true,
})
const image = (name: string, label: string): Field => ({
  name,
  label,
  type: 'upload',
  relationTo: 'media',
})

const headingFields: Field[] = [
  text('kicker', 'Surtitre'),
  text('title', 'Titre'),
  text('accent', 'Partie mise en valeur'),
  longText('intro', 'Introduction'),
]

const heading = (name: string, label: string, extra: Field[] = []): Field => ({
  name,
  label,
  type: 'group',
  fields: [...headingFields, ...extra],
})

const titledList = (name: string, label: string): Field => ({
  name,
  label,
  type: 'array',
  fields: [text('title', 'Titre'), text('text', 'Texte')],
})

const sectionOrder: Field = {
  name: 'sections',
  label: 'Ordre et affichage des sections',
  type: 'array',
  admin: { description: 'Glissez pour réordonner. Décochez pour masquer.' },
  fields: [
    {
      name: 'section',
      label: 'Section',
      type: 'select',
      required: true,
      options: Object.entries(SECTION_LABELS).map(([value, label]) => ({ value, label })),
    },
    { name: 'enabled', label: 'Afficher', type: 'checkbox', defaultValue: true },
  ],
}

export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: GLOBAL_LABELS.homepage,
  admin: {
    group: ADMIN_GROUPS.content,
    preview: (_doc, { locale }) => previewUrl('homepage', null, locale),
  },
  versions: { drafts: true, max: 25 },
  access: { read: anyStaff, update: contentTeam },
  hooks: { afterChange: [refreshWebsiteAfterGlobal] },
  fields: [
    sectionOrder,
    heading('hero', 'Ouverture', [
      text('titleEnd', 'Fin du titre'),
      text('note', 'Note'),
      image('desktopImage', 'Image ordinateur'),
      image('desktopImageRtl', 'Image ordinateur (arabe)'),
      image('mobileImage', 'Image mobile'),
      image('mobileImageRtl', 'Image mobile (arabe)'),
    ]),
    heading('services', 'Services', [text('titleEnd', 'Fin du titre')]),
    heading('catalogue', 'Catalogue', [
      {
        name: 'featured',
        label: 'Catégories mises en avant',
        type: 'relationship',
        relationTo: 'categories',
        hasMany: true,
        admin: { description: 'Vide : toutes les catégories visibles, dans l’ordre du catalogue.' },
      },
      longText('note', 'Note'),
    ]),
    {
      name: 'offers',
      label: 'Supers promos',
      type: 'group',
      fields: headingFields,
      admin: {
        description:
          'Écrivez {year} pour afficher l’année en cours. Les offres se gèrent dans Marketing › Supers promos.',
      },
    },
    heading('clients', 'Nos clients'),
    heading('method', 'Méthode et qualité', [
      text('titleEnd', 'Fin du titre'),
      image('image', 'Image'),
      titledList('steps', 'Étapes'),
      titledList('commitments', 'Engagements'),
    ]),
    heading('news', 'Actualités'),
    heading('quote', 'Demande de devis'),
    heading('contact', 'Contact'),
  ],
}
