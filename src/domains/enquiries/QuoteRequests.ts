import type { CollectionBeforeDeleteHook, CollectionConfig } from 'payload'
import { ASSIGNABLE_ROLES, validateAssignee } from './assignee'
import { LOCALE_NAMES, LOCALES } from '@/config/locales'
import { adminsOnly, nobody, salesTeam } from '@/domains/identity/access'
import { classifyEnquiry } from './classification'
import { allowsStatus, KIND_LABELS, STATUS_LABELS, STATUSES, STORED_KINDS } from './enquiryKinds'
import { DEADLINE_LABELS, DIMENSIONS_LABEL, PREFERRED_DATE_LABEL } from './staffLabels'
import { validPreferredDate, validQuantity } from './staffValidation'
import { DEADLINES } from './quoteSchema'
import { captureRevision, guardRevision } from './revision'
import { requestDb } from './rowLock'
import { recordStatusChange } from './statusHistory'
import { cancelForEnquiry } from '@/domains/notifications/outbox'
import { retryNotifications } from '@/domains/notifications/retryEndpoint'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

const submittedByVisitor = { update: () => false }
const quoteDetail = { condition: (data: { kind?: string }) => data?.kind !== 'contact' }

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
  labels: COLLECTION_LABELS.enquiries,
  admin: {
    group: ADMIN_GROUPS.requests,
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
      label: { fr: 'Référence', ar: 'المرجع', en: 'Reference' },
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
        {
          name: 'name',
          label: { fr: 'Nom', ar: 'الاسم', en: 'Name' },
          type: 'text',
          required: true,
          access: submittedByVisitor,
        },
        {
          name: 'contact',
          label: {
            fr: 'Téléphone ou e-mail',
            ar: 'الهاتف أو البريد الإلكتروني',
            en: 'Phone or email',
          },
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
          label: { fr: 'Service', ar: 'الخدمة', en: 'Service' },
          type: 'relationship',
          relationTo: 'services',
          access: submittedByVisitor,
        },
        {
          name: 'category',
          label: { fr: 'Catégorie', ar: 'الفئة', en: 'Category' },
          type: 'relationship',
          relationTo: 'categories',
          access: submittedByVisitor,
          admin: quoteDetail,
        },
      ],
    },
    {
      name: 'image',
      label: { fr: 'Visuel choisi', ar: 'الصورة المختارة', en: 'Chosen visual' },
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
          label: DIMENSIONS_LABEL,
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
          label: { fr: 'Échéance', ar: 'الموعد المطلوب', en: 'Deadline' },
          type: 'select',
          options: DEADLINES.map((value) => ({ label: DEADLINE_LABELS[value], value })),
          access: submittedByVisitor,
          admin: quoteDetail,
        },
        {
          name: 'preferredDate',
          label: PREFERRED_DATE_LABEL,
          type: 'text',
          maxLength: 10,
          validate: validPreferredDate,
          access: submittedByVisitor,
          admin: {
            condition: (data: { kind?: string; deadline?: string }) =>
              data?.kind !== 'contact' && data?.deadline === 'specific',
          },
        },
        {
          name: 'locale',
          label: { fr: 'Langue de la demande', ar: 'لغة الطلب', en: 'Request language' },
          type: 'select',
          options: LOCALES.map((value) => ({ label: LOCALE_NAMES[value].full, value })),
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
      label: COLLECTION_LABELS.artwork.plural,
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
      label: COLLECTION_LABELS.customers.singular,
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
      label: { fr: 'Historique des statuts', ar: 'سجل الحالات', en: 'Status history' },
      type: 'array',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
      fields: [
        {
          name: 'status',
          label: { fr: 'Statut', ar: 'الحالة', en: 'Status' },
          type: 'text',
          required: true,
        },
        {
          name: 'changedAt',
          label: { fr: 'Date', ar: 'التاريخ', en: 'Date' },
          type: 'date',
          required: true,
        },
        {
          name: 'changedBy',
          label: { fr: 'Par', ar: 'بواسطة', en: 'By' },
          type: 'relationship',
          relationTo: 'users',
        },
      ],
    },
  ],
}
