import type { CollectionBeforeDeleteHook, CollectionConfig } from 'payload'
import { LOCALES } from '@/config/locales'
import { adminsOnly, nobody, salesTeam } from '@/domains/identity/access'
import { DEADLINES } from './quoteSchema'
import { recordStatusChange } from './statusHistory'

const submittedByVisitor = { update: () => false }

const QUOTE_STATUSES = [
  { label: 'Nouvelle', value: 'new' },
  { label: 'En cours', value: 'in-progress' },
  { label: 'Devis envoyé', value: 'quoted' },
  { label: 'Acceptée', value: 'won' },
  { label: 'Clôturée', value: 'closed' },
]

const deleteArtwork: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await req.payload.delete({
    collection: 'enquiry-artwork',
    where: { quote: { equals: id } },
    req,
  })
}

export const QuoteRequests: CollectionConfig = {
  slug: 'quote-requests',
  labels: { singular: 'Demande de devis', plural: 'Demandes de devis' },
  admin: {
    group: 'Demandes',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'name', 'contact', 'status', 'createdAt'],
    listSearchableFields: ['reference', 'name', 'contact'],
  },
  defaultSort: '-createdAt',
  access: { read: salesTeam, create: nobody, update: salesTeam, delete: adminsOnly },
  hooks: { beforeChange: [recordStatusChange], beforeDelete: [deleteArtwork] },
  fields: [
    {
      name: 'reference',
      label: 'Référence',
      type: 'text',
      required: true,
      unique: true,
      access: submittedByVisitor,
    },
    {
      name: 'submissionKey',
      type: 'text',
      required: true,
      unique: true,
      access: submittedByVisitor,
      admin: { hidden: true },
    },
    {
      type: 'row',
      fields: [
        { name: 'name', label: 'Nom', type: 'text', required: true, access: submittedByVisitor },
        {
          name: 'contact',
          label: 'Téléphone ou e-mail',
          type: 'text',
          required: true,
          access: submittedByVisitor,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'service',
          label: 'Service',
          type: 'relationship',
          relationTo: 'services',
          access: submittedByVisitor,
        },
        {
          name: 'category',
          label: 'Catégorie',
          type: 'relationship',
          relationTo: 'categories',
          access: submittedByVisitor,
        },
      ],
    },
    {
      name: 'image',
      label: 'Visuel choisi',
      type: 'upload',
      relationTo: 'media',
      access: submittedByVisitor,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'dimensions',
          label: 'Dimensions ou quantité',
          type: 'text',
          access: submittedByVisitor,
        },
        {
          name: 'deadline',
          label: 'Échéance',
          type: 'select',
          options: [...DEADLINES],
          access: submittedByVisitor,
        },
        {
          name: 'locale',
          label: 'Langue',
          type: 'select',
          options: [...LOCALES],
          access: submittedByVisitor,
        },
      ],
    },
    { name: 'message', label: 'Projet', type: 'textarea', access: submittedByVisitor },
    {
      name: 'artwork',
      label: 'Fichiers du client',
      type: 'join',
      collection: 'enquiry-artwork',
      on: 'quote',
    },
    {
      name: 'status',
      label: 'Statut',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: QUOTE_STATUSES,
      admin: { position: 'sidebar' },
    },
    {
      name: 'customer',
      label: 'Compte client',
      type: 'relationship',
      relationTo: 'customers',
      index: true,
      access: submittedByVisitor,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'assignedTo',
      label: 'Responsable',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
    },
    { name: 'internalNotes', label: 'Notes internes', type: 'textarea' },
    {
      name: 'history',
      label: 'Historique des statuts',
      type: 'array',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
      fields: [
        { name: 'status', label: 'Statut', type: 'text', required: true },
        { name: 'changedAt', label: 'Date', type: 'date', required: true },
        { name: 'changedBy', label: 'Par', type: 'relationship', relationTo: 'users' },
      ],
    },
  ],
}
