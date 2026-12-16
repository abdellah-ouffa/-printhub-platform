import type { CollectionBeforeDeleteHook, CollectionConfig } from 'payload'
import { ASSIGNABLE_ROLES, validateAssignee } from './assignee'
import { LOCALES } from '@/config/locales'
import { adminsOnly, nobody, salesTeam } from '@/domains/identity/access'
import { classifyEnquiry } from './classification'
import { allowsStatus, KIND_LABELS, STATUS_LABELS, STATUSES, STORED_KINDS } from './enquiryKinds'
import { isCalendarDate } from './preferredDate'
import { DEADLINES } from './quoteSchema'
import { captureRevision, guardRevision } from './revision'
import { requestDb } from './rowLock'
import { recordStatusChange } from './statusHistory'
import { cancelForEnquiry } from '@/domains/notifications/outbox'
import { retryNotifications } from '@/domains/notifications/retryEndpoint'

const submittedByVisitor = { update: () => false }
const quoteDetail = { condition: (data: { kind?: string }) => data?.kind !== 'contact' }

const validQuantity = (value: unknown) =>
  value === null ||
  value === undefined ||
  (Number.isSafeInteger(value) && Number(value) >= 1) ||
  'Indiquez une quantité entière positive.'

const validPreferredDate = (value: unknown) =>
  value === null ||
  value === undefined ||
  isCalendarDate(value) ||
  'Indiquez une date réelle au format AAAA-MM-JJ.'

const QUOTE_STATUSES = STATUSES.map((value) => ({ label: STATUS_LABELS[value], value }))

const deleteArtwork: CollectionBeforeDeleteHook = async ({ id, req }) => {
  await cancelForEnquiry(await requestDb(req), Number(id))
  await req.payload.delete({
    collection: 'enquiry-artwork',
    where: { quote: { equals: id } },
    req,
  })
}

export const QuoteRequests: CollectionConfig = {
  slug: 'quote-requests',
  labels: {
    singular: { fr: 'Demande', ar: 'طلب', en: 'Enquiry' },
    plural: { fr: 'Demandes reçues', ar: 'الطلبات الواردة', en: 'Enquiries' },
  },
  admin: {
    group: 'Demandes',
    useAsTitle: 'reference',
    defaultColumns: ['reference', 'kind', 'name', 'contact', 'status', 'createdAt'],
    listSearchableFields: ['reference', 'name', 'contact'],
    components: {
      beforeListTable: ['/components/admin/EnquiryViews#EnquiryViews'],
      views: {
        edit: {
          default: { Component: '/components/admin/enquiry/EnquiryWorkspace#EnquiryWorkspace' },
        },
      },
    },
  },
  defaultSort: '-createdAt',
  endpoints: [retryNotifications],
  access: { read: salesTeam, create: nobody, update: salesTeam, delete: adminsOnly },
  hooks: {
    beforeOperation: [captureRevision],
    beforeChange: [guardRevision, classifyEnquiry, recordStatusChange],
    beforeDelete: [deleteArtwork],
  },
  fields: [
    {
      name: 'kind',
      label: { fr: 'Type', ar: 'النوع', en: 'Type' },
      type: 'select',
      required: true,
      index: true,
      options: STORED_KINDS.map((value) => ({ label: KIND_LABELS[value], value })),
      admin: {
        position: 'sidebar',
        disableBulkEdit: true,
        description: {
          fr: 'Une demande « À classer » peut recevoir un type une seule fois.',
          ar: 'يمكن تحديد نوع الطلب «بانتظار التصنيف» مرة واحدة فقط.',
          en: 'A request marked “To classify” can be given a type once.',
        },
      },
    },
    {
      name: 'classifiedBy',
      label: { fr: 'Classée par', ar: 'صنّفه', en: 'Classified by' },
      type: 'relationship',
      relationTo: 'users',
      access: submittedByVisitor,
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) => Boolean(data?.classifiedAt),
      },
    },
    {
      name: 'classifiedAt',
      label: { fr: 'Classée le', ar: 'تاريخ التصنيف', en: 'Classified on' },
      type: 'date',
      access: submittedByVisitor,
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
        condition: (data) => Boolean(data?.classifiedAt),
      },
    },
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
          admin: quoteDetail,
        },
      ],
    },
    {
      name: 'image',
      label: 'Visuel choisi',
      type: 'upload',
      relationTo: 'media',
      access: submittedByVisitor,
      admin: quoteDetail,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'dimensions',
          label: 'Dimensions ou quantité',
          type: 'text',
          access: submittedByVisitor,
          admin: quoteDetail,
        },
        {
          name: 'quantity',
          label: { fr: 'Quantité', ar: 'الكمية', en: 'Quantity' },
          type: 'number',
          min: 1,
          validate: validQuantity,
          access: submittedByVisitor,
          admin: { ...quoteDetail, step: 1 },
        },
        {
          name: 'deadline',
          label: 'Échéance',
          type: 'select',
          options: [...DEADLINES],
          access: submittedByVisitor,
          admin: quoteDetail,
        },
        {
          name: 'preferredDate',
          label: { fr: 'Date souhaitée', ar: 'التاريخ المرغوب', en: 'Preferred date' },
          type: 'text',
          maxLength: 10,
          validate: validPreferredDate,
          access: submittedByVisitor,
          admin: {
            condition: (data: { kind?: string; deadline?: string }) =>
              data?.kind !== 'contact' && data?.deadline === 'specific',
            description: {
              fr: 'Date calendaire choisie par le client, sans heure. Souhait à confirmer.',
              ar: 'تاريخ اختاره الزبون، بدون ساعة. رغبة تحتاج إلى تأكيد.',
              en: 'Calendar date chosen by the customer, without a time. A wish to confirm.',
            },
          },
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
    {
      name: 'message',
      label: { fr: 'Message', ar: 'الرسالة', en: 'Message' },
      type: 'textarea',
      access: submittedByVisitor,
    },
    {
      name: 'artwork',
      label: 'Fichiers du client',
      type: 'join',
      collection: 'enquiry-artwork',
      on: 'quote',
    },
    {
      name: 'status',
      label: { fr: 'Statut', ar: 'الحالة', en: 'Status' },
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: QUOTE_STATUSES,
      filterOptions: ({ data, options }) =>
        options.filter((option) =>
          allowsStatus(data?.kind, typeof option === 'string' ? option : option.value),
        ),
      admin: { position: 'sidebar', disableBulkEdit: true },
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
      label: { fr: 'Responsable', ar: 'المسؤول', en: 'Assigned to' },
      type: 'relationship',
      relationTo: 'users',
      validate: validateAssignee,
      filterOptions: { role: { in: [...ASSIGNABLE_ROLES] } },
      admin: { position: 'sidebar', disableBulkEdit: true },
    },
    {
      name: 'internalNotes',
      label: { fr: 'Notes internes', ar: 'ملاحظات داخلية', en: 'Internal notes' },
      type: 'textarea',
      admin: { disableBulkEdit: true },
    },
    {
      name: 'revision',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
      admin: { hidden: true, disableBulkEdit: true },
    },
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
