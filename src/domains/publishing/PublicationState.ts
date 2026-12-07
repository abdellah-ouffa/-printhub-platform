import type { GlobalConfig } from 'payload'
import { nobody } from '@/domains/identity/access'

export const PublicationState: GlobalConfig = {
  slug: 'publication-state',
  admin: { hidden: true },
  access: { read: nobody, update: nobody },
  fields: [{ name: 'revision', type: 'text', required: true }],
}
