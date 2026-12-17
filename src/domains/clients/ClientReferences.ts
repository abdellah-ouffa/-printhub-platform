import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { requireClientApproval } from './clientApproval'
import { validateWebsite } from './websiteValidation'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const ClientReferences = editorialCollection({
  slug: 'client-references',
  labels: COLLECTION_LABELS.clients,
  titleField: 'companyName',
  group: ADMIN_GROUPS.marketing,
  orderable: true,
  beforeChange: [requireClientApproval],
  fields: [
    { name: 'companyName', label: 'Entreprise', type: 'text', required: true },
    {
      name: 'accessibleLabel',
      label: 'Nom lu par les lecteurs d’écran',
      type: 'text',
      required: true,
      localized: true,
    },
    { name: 'logo', label: 'Logo', type: 'upload', relationTo: 'media', required: true },
    { name: 'featured', label: 'Mis en avant', type: 'checkbox', defaultValue: false },
    {
      name: 'opticalScale',
      label: 'Ajustement optique',
      type: 'number',
      required: true,
      defaultValue: 1,
      min: 0.7,
      max: 1.3,
      admin: { step: 0.02 },
    },
    { name: 'website', label: 'Site web', type: 'text', validate: validateWebsite },
    {
      name: 'publicationApproval',
      label: 'Accord de publication (interne)',
      type: 'group',
      fields: [
        { name: 'approved', label: 'Accord obtenu', type: 'checkbox', defaultValue: false },
        { name: 'evidence', label: 'Preuve ou référence', type: 'textarea' },
      ],
    },
    { name: 'internalNotes', label: 'Notes internes', type: 'textarea' },
  ],
})
