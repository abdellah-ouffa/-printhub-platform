import type { CollectionConfig } from 'payload'
import { LOCALES } from '@/config/locales'
import { adminsOnly, anyStaff, contentTeam, nobody } from '@/domains/identity/access'
import { refreshWebsite } from '@/domains/publishing/contentRevision'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  labels: COLLECTION_LABELS.reviews,
  admin: {
    group: ADMIN_GROUPS.requests,
    useAsTitle: 'name',
    defaultColumns: ['name', 'rating', 'moderation', 'createdAt'],
  },
  access: { read: anyStaff, create: nobody, update: contentTeam, delete: adminsOnly },
  hooks: refreshWebsite,
  fields: [
    {
      name: 'name',
      label: 'Nom ou entreprise',
      type: 'text',
      required: true,
      access: { update: () => false },
    },
    {
      name: 'rating',
      label: 'Note',
      type: 'number',
      required: true,
      min: 1,
      max: 5,
      access: { update: () => false },
    },
    {
      name: 'comment',
      label: 'Avis',
      type: 'textarea',
      required: true,
      access: { update: () => false },
    },
    {
      name: 'locale',
      label: 'Langue',
      type: 'select',
      options: [...LOCALES],
      required: true,
      access: { update: () => false },
    },
    {
      name: 'moderation',
      label: 'Modération',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'À vérifier', value: 'pending' },
        { label: 'Publié', value: 'approved' },
        { label: 'Refusé', value: 'rejected' },
      ],
      admin: { position: 'sidebar' },
    },
  ],
}
