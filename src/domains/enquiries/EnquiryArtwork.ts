import type { CollectionConfig } from 'payload'
import { env } from '@/config/env'
import { adminsOnly, nobody, salesTeam } from '@/domains/identity/access'
import { ATTACHMENT_TYPES } from './quoteSchema'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

function protectDownload({ headers }: { headers: Headers }): Headers {
  headers.set('Cache-Control', 'private, no-store')
  headers.set('Content-Disposition', 'attachment')
  return headers
}

export const EnquiryArtwork: CollectionConfig = {
  slug: 'enquiry-artwork',
  labels: COLLECTION_LABELS.artwork,
  admin: { group: ADMIN_GROUPS.requests, useAsTitle: 'filename' },
  access: { read: salesTeam, create: nobody, update: nobody, delete: adminsOnly },
  upload: {
    staticDir: env.ARTWORK_DIR,
    mimeTypes: [...ATTACHMENT_TYPES],
    pasteURL: false,
    crop: false,
    focalPoint: false,
    modifyResponseHeaders: protectDownload,
  },
  fields: [
    {
      name: 'quote',
      label: COLLECTION_LABELS.enquiries.singular,
      type: 'relationship',
      relationTo: 'quote-requests',
      required: true,
      index: true,
    },
  ],
}
