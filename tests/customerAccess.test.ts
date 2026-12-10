import type { Access, FieldAccess, PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'
import { Customers } from '@/domains/customers/Customers'

type Identity = { collection: 'users'; role: string } | { collection: 'customers' } | null

const OWN_ID = 41

const requestFor = (identity: Identity) =>
  ({ user: identity && { id: OWN_ID, ...identity } }) as unknown as PayloadRequest

const decide = (rule: Access | undefined, identity: Identity) =>
  rule?.({ req: requestFor(identity) } as Parameters<Access>[0])

const googleField = Customers.fields.find(
  (field) => 'name' in field && field.name === 'googleId',
) as { access: { read: FieldAccess } }

const readGoogle = (identity: Identity) =>
  googleField.access.read({ req: requestFor(identity) } as Parameters<FieldAccess>[0])

const ONLY_OWN = { id: { equals: OWN_ID } }

describe('customer account access', () => {
  it('lets administrators read and update every account with its Google link', () => {
    const admin = { collection: 'users' as const, role: 'admin' }
    expect(decide(Customers.access?.read, admin)).toBe(true)
    expect(decide(Customers.access?.update, admin)).toBe(true)
    expect(readGoogle(admin)).toBe(true)
  })

  it('lets sales read contact details but never change accounts or see the Google link', () => {
    const sales = { collection: 'users' as const, role: 'sales' }
    expect(decide(Customers.access?.read, sales)).toBe(true)
    expect(decide(Customers.access?.update, sales)).toBe(false)
    expect(decide(Customers.access?.delete, sales)).toBe(false)
    expect(readGoogle(sales)).toBe(false)
  })

  it('keeps content editors and visitors out of customer accounts', () => {
    const editor = { collection: 'users' as const, role: 'editor' }
    for (const identity of [editor, null]) {
      expect(decide(Customers.access?.read, identity)).toBe(false)
      expect(decide(Customers.access?.update, identity)).toBe(false)
      expect(readGoogle(identity)).toBe(false)
    }
  })

  it('limits a customer to their own account without the Google link', () => {
    const customer = { collection: 'customers' as const }
    expect(decide(Customers.access?.read, customer)).toEqual(ONLY_OWN)
    expect(decide(Customers.access?.update, customer)).toEqual(ONLY_OWN)
    expect(decide(Customers.access?.delete, customer)).toBe(false)
    expect(readGoogle(customer)).toBe(false)
  })

  it('never creates accounts through the API or opens the admin to customers', () => {
    for (const identity of [null, { collection: 'customers' as const }]) {
      expect(decide(Customers.access?.create, identity)).toBe(false)
    }
    expect(decide(Customers.access?.admin, { collection: 'customers' })).toBe(false)
  })
})
