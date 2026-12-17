import { APIError, type CollectionBeforeOperationHook, type CollectionConfig } from 'payload'
import { env } from '@/config/env'
import { adminsOnly, anyStaff, contentTeam } from '@/domains/identity/access'
import { demoField } from '@/domains/publishing/publicationFields'
import { refreshWebsite } from '@/domains/publishing/contentRevision'
import { findImageProblem } from './imageValidation'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

const IMAGE_PROBLEM_MESSAGES = {
  unreadable: 'Le fichier n’est pas une image JPG, PNG ou WebP lisible.',
  'too-large': 'L’image dépasse 60 mégapixels.',
}

const rejectInvalidImage: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if ((operation === 'create' || operation === 'update') && req.file) {
    const problem = await findImageProblem(req.file.data)
    if (problem) throw new APIError(IMAGE_PROBLEM_MESSAGES[problem], 400, undefined, true)
  }
  return args
}

const webp = { format: 'webp' as const, options: { quality: 82 } }
const responsive = (name: string, width: number) => ({
  name,
  width,
  formatOptions: webp,
})

export const Media: CollectionConfig = {
  slug: 'media',
  labels: COLLECTION_LABELS.media,
  admin: {
    group: ADMIN_GROUPS.media,
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'alt', 'isDemo', 'updatedAt'],
  },
  access: {
    read: (args) => args.isReadingStaticFile === true || anyStaff(args),
    create: contentTeam,
    update: contentTeam,
    delete: adminsOnly,
  },
  upload: {
    staticDir: env.MEDIA_DIR,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    pasteURL: false,
    focalPoint: true,
    adminThumbnail: 'thumb',
    resizeOptions: { width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true },
    formatOptions: { format: 'webp', options: { quality: 86 } },
    imageSizes: [
      responsive('thumb', 240),
      responsive('small', 600),
      responsive('medium', 960),
      responsive('large', 1440),
      responsive('wide', 1920),
    ],
  },
  hooks: { beforeOperation: [rejectInvalidImage], ...refreshWebsite },
  fields: [
    {
      name: 'alt',
      label: 'Texte alternatif',
      type: 'text',
      required: true,
      localized: true,
      admin: { description: 'Décrit l’image pour les lecteurs d’écran, dans chaque langue.' },
    },
    { name: 'caption', label: 'Légende', type: 'text', localized: true },
    {
      name: 'reviewNotes',
      label: 'Notes de révision (internes)',
      type: 'textarea',
      admin: { description: 'Jamais affichées sur le site.' },
    },
    demoField,
  ],
}
