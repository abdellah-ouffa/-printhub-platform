import type { CollectionConfig } from 'payload'
import { LOCALES } from '@/config/locales'
import { adminsOnly, nobody } from '@/domains/identity/access'

export const NewsletterSubscribers: CollectionConfig = {
  slug: 'newsletter-subscribers',
  labels: { singular: 'Abonné', plural: 'Abonnés newsletter' },
  admin: {
    group: 'Demandes',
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
