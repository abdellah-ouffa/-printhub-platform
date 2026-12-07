import type { Access, CollectionConfig } from 'payload'
import { env } from '@/config/env'
import { adminFieldOnly, adminsOnly, hasRole } from './access'

const SESSION_SECONDS = 8 * 60 * 60
const LOCK_MILLISECONDS = 10 * 60 * 1000

const adminOrSelf: Access = ({ req }) => {
  if (hasRole(req, 'admin')) return true
  return req.user ? { id: { equals: req.user.id } } : false
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Compte équipe', plural: 'Comptes équipe' },
  auth: {
    tokenExpiration: SESSION_SECONDS,
    maxLoginAttempts: 5,
    lockTime: LOCK_MILLISECONDS,
    cookies: { sameSite: 'Lax', secure: env.SECURE_COOKIES },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role'],
    group: 'Administration',
  },
  access: {
    admin: ({ req }) => Boolean(req.user),
    create: adminsOnly,
    delete: adminsOnly,
    unlock: adminsOnly,
    read: adminOrSelf,
    update: adminOrSelf,
  },
  fields: [
    { name: 'name', label: 'Nom', type: 'text', required: true },
    {
      name: 'role',
      label: 'Rôle',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      options: [
        { label: 'Administrateur', value: 'admin' },
        { label: 'Contenu et traduction', value: 'editor' },
        { label: 'Commercial', value: 'sales' },
      ],
      access: { create: adminFieldOnly, update: adminFieldOnly },
    },
  ],
}
