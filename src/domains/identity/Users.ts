import type { Access, CollectionConfig } from 'payload'
import { env } from '@/config/env'
import { limitAuthentication, rememberDevice } from '@/domains/protection/loginLimits'
import { adminFieldOnly, adminsOnly, hasRole, staffUser } from './access'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

const SESSION_SECONDS = 8 * 60 * 60

const adminOrSelf: Access = ({ req }) => {
  if (hasRole(req, 'admin')) return true
  const staff = staffUser(req)
  return staff ? { id: { equals: staff.id } } : false
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: COLLECTION_LABELS.users,
  auth: {
    tokenExpiration: SESSION_SECONDS,
    maxLoginAttempts: 0,
    cookies: { sameSite: 'Lax', secure: env.SECURE_COOKIES },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role'],
    group: ADMIN_GROUPS.administration,
  },
  hooks: { beforeOperation: [limitAuthentication], afterLogin: [rememberDevice] },
  access: {
    admin: ({ req }) => Boolean(staffUser(req)),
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
