import type { CollectionConfig } from 'payload'
import { adminsOnly, anyStaff, contentTeam } from '@/domains/identity/access'
import { refreshWebsite } from './contentRevision'
import { blockDemoPublishing } from './demoGuard'
import { previewUrl } from './previewUrl'
import { publicationFields } from './publicationFields'

type EditorialOptions = Pick<CollectionConfig, 'slug' | 'labels' | 'fields'> & {
  titleField: string
  group?: string
  defaultColumns?: string[]
  orderable?: boolean
  beforeChange?: NonNullable<CollectionConfig['hooks']>['beforeChange']
}

const KEPT_VERSIONS = 25

export function editorialCollection(options: EditorialOptions): CollectionConfig {
  const { titleField, group = 'Contenu', orderable = false, beforeChange = [] } = options
  return {
    slug: options.slug,
    labels: options.labels,
    orderable,
    versions: { drafts: true, maxPerDoc: KEPT_VERSIONS },
    access: { read: anyStaff, create: contentTeam, update: contentTeam, delete: adminsOnly },
    admin: {
      group,
      useAsTitle: titleField,
      defaultColumns: options.defaultColumns ?? [titleField, '_status', 'visibility', 'isDemo'],
      preview: (doc, { locale }) => previewUrl(options.slug, doc.id, locale),
    },
    hooks: {
      beforeChange: [blockDemoPublishing, ...beforeChange],
      ...refreshWebsite,
    },
    fields: [...options.fields, ...publicationFields],
  }
}
