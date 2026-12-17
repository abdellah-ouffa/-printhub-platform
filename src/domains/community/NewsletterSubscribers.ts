import type { CollectionConfig } from 'payload'
import { LOCALES } from '@/config/locales'
import { adminsOnly, nobody } from '@/domains/identity/access'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const NewsletterSubscribers: CollectionConfig = {
  slug: 'newsletter-subscribers',
  labels: COLLECTION_LABELS.subscribers,
  admin: {
    group: ADMIN_GROUPS.requests,
    useAsTitle: 'email',
    defaultColumns: ['email', 'locale', 'createdAt'],
  },
  access: { read: adminsOnly, create: nobody, update: nobody, delete: adminsOnly },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true },
    { name: 'locale', label: 'Langue', type: 'select', options: [...LOCALES], required: true },
    { name: 'consentedAt', label: 'Accord donné le', type: 'date', required: true },
  ],
}
