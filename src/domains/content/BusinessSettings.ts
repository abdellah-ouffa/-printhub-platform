import type { GlobalConfig } from 'payload'
import { anyStaff, contentTeam } from '@/domains/identity/access'
import { refreshWebsiteAfterGlobal } from '@/domains/publishing/contentRevision'
import { validateWebsite } from '@/domains/clients/websiteValidation'
import { SOCIAL_NETWORK_NAMES } from './socialNetworks'
import { ADMIN_GROUPS, GLOBAL_LABELS } from '@/config/adminLabels'

export const BusinessSettings: GlobalConfig = {
  slug: 'business-settings',
  label: GLOBAL_LABELS.business,
  admin: { group: ADMIN_GROUPS.content },
  access: { read: anyStaff, update: contentTeam },
  hooks: { afterChange: [refreshWebsiteAfterGlobal] },
  fields: [
    { name: 'tagline', label: 'Présentation courte', type: 'text', localized: true },
    { name: 'address', label: 'Adresse', type: 'textarea', required: true, localized: true },
    { name: 'openingHours', label: 'Horaires', type: 'textarea', localized: true },
    { name: 'email', label: 'E-mail', type: 'email', required: true },
    {
      name: 'phones',
      label: 'Téléphones',
      type: 'array',
      fields: [
        { name: 'label', label: 'Libellé', type: 'text', localized: true },
        {
          name: 'number',
          label: 'Numéro international',
          type: 'text',
          required: true,
          validate: (value: unknown) =>
            (typeof value === 'string' && /^\+[0-9 ]{8,20}$/.test(value)) ||
            'Format attendu : +212 6 00 00 00 00',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'latitude', label: 'Latitude', type: 'number', min: -90, max: 90 },
        { name: 'longitude', label: 'Longitude', type: 'number', min: -180, max: 180 },
      ],
    },
    { name: 'directionsUrl', label: 'Lien itinéraire', type: 'text', validate: validateWebsite },
    { name: 'placeUrl', label: 'Lien Google Maps', type: 'text', validate: validateWebsite },
    {
      name: 'mapImage',
      label: 'Carte statique',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Ajoutez l’attribution des données dans la légende de l’image.' },
    },
    {
      name: 'socialLinks',
      label: 'Réseaux sociaux',
      type: 'array',
      fields: [
        {
          name: 'network',
          label: 'Réseau',
          type: 'select',
          required: true,
          options: Object.entries(SOCIAL_NETWORK_NAMES).map(([value, label]) => ({ label, value })),
        },
        { name: 'url', label: 'Adresse', type: 'text', required: true, validate: validateWebsite },
      ],
    },
  ],
}
