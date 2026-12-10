import { Forbidden, type CollectionBeforeOperationHook, type PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'
import { Customers } from '@/domains/customers/Customers'
import { limitProfileChanges, refusedProfileFields } from '@/domains/customers/profileChanges'

type HookArgs = Parameters<CollectionBeforeOperationHook>[0]

const customer = { id: 7, collection: 'customers' }
const admin = { id: 1, collection: 'users', role: 'admin' }
const sales = { id: 2, collection: 'users', role: 'sales' }

function run(
  data: Record<string, unknown>,
  user: object | null,
  { operation = 'update', overrideAccess = false } = {},
) {
  const req = { user, t: (key: string) => key } as unknown as PayloadRequest
  const args = { data, overrideAccess, req }
  return () =>
    limitProfileChanges({
      args,
      collection: Customers,
      context: {},
      operation,
      req,
    } as unknown as HookArgs)
}

const SENSITIVE = [
  { email: 'autre@example.com' },
  { password: 'NouveauMot2026' },
  { sessions: [] },
  { salt: 'x', hash: 'y' },
  { resetPasswordToken: 'x' },
  { loginAttempts: 0, lockUntil: null },
  { googleId: 'google-forged' },
  { termsAcceptedAt: null },
  { newsletter: true },
  { name: 'Nom', email: 'melange@example.com' },
]

describe('customer profile changes', () => {
  it('lists only the approved profile fields as changeable', () => {
    expect(refusedProfileFields({ name: 'a', accountType: 'company', company: 'b' })).toEqual([])
    expect(refusedProfileFields({ phone: '0600000000', locale: 'ar' })).toEqual([])
    expect(refusedProfileFields({ name: 'a', password: 'b', email: 'c' })).toEqual([
      'password',
      'email',
    ])
  })

  it('refuses every credential, session, identity or mixed change by a customer', () => {
    for (const data of SENSITIVE) {
      expect(run(data, customer), JSON.stringify(data)).toThrow(Forbidden)
    }
  })

  it('refuses the same changes from any other non-admin request', () => {
    for (const user of [sales, null]) {
      expect(run({ password: 'NouveauMot2026' }, user)).toThrow(Forbidden)
    }
  })

  it('lets a customer change approved profile fields', () => {
    expect(run({ name: 'Nom', phone: '0600000000', locale: 'en' }, customer)).not.toThrow()
  })

  it('keeps administrator and trusted server changes working', () => {
    expect(run({ email: 'nouveau@example.com', password: 'x' }, admin)).not.toThrow()
    expect(run({ googleId: 'g' }, null, { overrideAccess: true })).not.toThrow()
  })

  it('leaves other operations to their own rules', () => {
    expect(run({ password: 'x' }, customer, { operation: 'login' })).not.toThrow()
  })
})
