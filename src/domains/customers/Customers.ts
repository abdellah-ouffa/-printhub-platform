import type { Access, CollectionConfig, FieldAccess } from 'payload'
import { LOCALES } from '@/config/locales'
import { env } from '@/config/env'
import { limitAuthentication, rememberDevice } from '@/domains/protection/loginLimits'
import { adminsOnly, customerUser, hasRole, nobody, STAFF_ROLES } from '@/domains/identity/access'

const SESSION_SECONDS = 30 * 24 * 60 * 60

const ownAccount = (req: Parameters<Access>[0]['req']) => {
  const customer = customerUser(req)
  return customer ? { id: { equals: customer.id } } : false
}

const staffOrSelf: Access = ({ req }) => hasRole(req, ...STAFF_ROLES) || ownAccount(req)
const salesOrSelf: Access = ({ req }) => hasRole(req, 'admin', 'sales') || ownAccount(req)

const staffField: FieldAccess = ({ req }) => hasRole(req, ...STAFF_ROLES)
const serverOnly: FieldAccess = () => false

export const ACCOUNT_TYPES = ['person', 'company'] as const

export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: { singular: 'Compte client', plural: 'Comptes clients' },
  auth: {
    tokenExpiration: SESSION_SECONDS,
    maxLoginAttempts: 0,
    cookies: { sameSite: 'Lax', secure: env.SECURE_COOKIES },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'accountType', 'createdAt'],
    group: 'Demandes',
    description:
      'Comptes créés par les clients sur le site. Ils ne donnent jamais accès à l’administration.',
  },
  hooks: { beforeOperation: [limitAuthentication], afterLogin: [rememberDevice] },
  access: {
    admin: () => false,
    create: nobody,
    read: staffOrSelf,
    update: salesOrSelf,
    delete: adminsOnly,
    unlock: adminsOnly,
  },
  fields: [
    { name: 'name', label: 'Nom', type: 'text', required: true, maxLength: 120 },
    {
      type: 'row',
      fields: [
        {
          name: 'accountType',
          label: 'Type de compte',
          type: 'select',
          required: true,
          defaultValue: 'person',
          options: [
            { label: 'Particulier', value: 'person' },
            { label: 'Entreprise', value: 'company' },
          ],
        },
        { name: 'company', label: 'Entreprise', type: 'text', maxLength: 160 },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'phone', label: 'Téléphone', type: 'text', maxLength: 32 },
        {
          name: 'locale',
          label: 'Langue',
          type: 'select',
          options: LOCALES.map((locale) => ({ label: locale.toUpperCase(), value: locale })),
        },
      ],
    },
    { name: 'newsletter', label: 'Newsletter acceptée', type: 'checkbox', defaultValue: false },
    {
      name: 'termsAcceptedAt',
      label: 'Conditions acceptées le',
      type: 'date',
      access: { create: serverOnly, update: serverOnly },
      admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'googleId',
      label: 'Compte Google relié',
      type: 'text',
      index: true,
      access: { read: staffField, create: serverOnly, update: serverOnly },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
}
