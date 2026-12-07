import { editorialCollection } from '@/domains/publishing/editorialCollection'
import { requireOrderedSchedule, scheduleFields } from '@/domains/publishing/scheduleFields'

export const Announcements = editorialCollection({
  slug: 'announcements',
  labels: { singular: 'Annonce', plural: 'Annonces' },
  titleField: 'message',
  group: 'Marketing',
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
