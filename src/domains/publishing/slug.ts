import type { Field, FieldHook } from 'payload'

const MAX_SLUG_LENGTH = 80

export function createSlug(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/^-+|-+$/g, '')
}

const fillFromTitle: FieldHook = ({ value, siblingData }) => {
  const source: unknown = value || siblingData.title
  return typeof source === 'string' ? createSlug(source) || null : null
}

export const slugField: Field = {
  name: 'slug',
  label: 'Adresse de la page',
  type: 'text',
  localized: true,
  unique: true,
  index: true,
  hooks: { beforeValidate: [fillFromTitle] },
  admin: {
    position: 'sidebar',
    description: 'Remplie à partir du titre si elle est vide. Propre à chaque langue.',
  },
}
