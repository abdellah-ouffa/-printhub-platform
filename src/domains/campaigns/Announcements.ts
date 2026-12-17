import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { requireOrderedSchedule, scheduleFields } from '@/domains/publishing/scheduleFields'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

export const Announcements = editorialCollection({
  slug: 'announcements',
  labels: COLLECTION_LABELS.announcements,
  titleField: 'message',
  group: ADMIN_GROUPS.marketing,
  orderable: true,
  beforeChange: [requireOrderedSchedule],
  fields: [
    {
      name: 'message',
      label: 'Message',
      type: 'text',
      required: true,
      localized: true,
      maxLength: 160,
    },
    {
      name: 'article',
      label: 'Article lié',
      type: 'relationship',
      relationTo: 'articles',
      admin: { description: 'Facultatif. Ajoute un lien vers l’article.' },
    },
    ...scheduleFields(),
  ],
})
