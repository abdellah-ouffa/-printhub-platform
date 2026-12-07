import type { Field } from 'payload'
import { adminFieldOnly } from '@/domains/identity/access'

export const demoField: Field = {
  name: 'isDemo',
  label: 'Contenu de démonstration',
  type: 'checkbox',
  defaultValue: false,
  index: true,
  access: { create: adminFieldOnly, update: adminFieldOnly },
  admin: {
    position: 'sidebar',
    description: 'Jamais affiché lorsque SHOW_DEMO_CONTENT est désactivé.',
  },
}

export const publicationFields: Field[] = [
  {
    name: 'visibility',
    label: 'Visibilité',
    type: 'select',
    required: true,
    defaultValue: 'visible',
    index: true,
    options: [
      { label: 'Visible', value: 'visible' },
      { label: 'Masqué', value: 'hidden' },
      { label: 'Archivé', value: 'archived' },
    ],
    admin: {
      position: 'sidebar',
      description: 'Un contenu masqué ou archivé reste modifiable ici mais disparaît du site.',
    },
  },
  demoField,
]
