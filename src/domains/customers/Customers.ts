import type { Access, CollectionConfig, FieldAccess } from 'payload'
import { LOCALES } from '@/config/locales'
import { env } from '@/config/env'
import { limitAuthentication, rememberDevice } from '@/domains/protection/loginLimits'
import {
  adminFieldOnly,
  adminsOnly,
  customerUser,
  hasRole,
  nobody,
} from '@/domains/identity/access'
import { limitProfileChanges } from './profileChanges'
import { ADMIN_GROUPS, COLLECTION_LABELS } from '@/config/adminLabels'

const SESSION_SECONDS = 30 * 24 * 60 * 60

const ownAccount = (req: Parameters<Access>[0]['req']) => {
  const customer = customerUser(req)
  return customer ? { id: { equals: customer.id } } : false
}

const salesOrSelf: Access = ({ req }) => hasRole(req, 'admin', 'sales') || ownAccount(req)
const adminOrSelf: Access = ({ req }) => hasRole(req, 'admin') || ownAccount(req)

const serverOnly: FieldAccess = () => false

export const ACCOUNT_TYPES = ['person', 'company'] as const

export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: COLLECTION_LABELS.customers,
  auth: {
    tokenExpiration: SESSION_SECONDS,
    maxLoginAttempts: 0,
    cookies: { sameSite: 'Lax', secure: env.SECURE_COOKIES },
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'accountType', 'createdAt'],
    group: ADMIN_GROUPS.requests,
    description:
      'Comptes créés par les clients sur le site. Ils ne donnent jamais accès à l’administration.',
  },
  hooks: {
    beforeOperation: [limitAuthentication, limitProfileChanges],
    afterLogin: [rememberDevice],
  },
  access: {
    admin: () => false,
    create: nobody,
    read: salesOrSelf,
    update: adminOrSelf,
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
      access: { read: adminFieldOnly, create: serverOnly, update: serverOnly },
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
}
