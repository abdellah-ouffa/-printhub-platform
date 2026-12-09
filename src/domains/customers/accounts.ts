import { randomBytes } from 'node:crypto'
import type { Payload } from 'payload'
import type { Locale } from '@/config/locales'
import type { GoogleIdentity } from './google'
import type { SignupInput } from './customerSchemas'

export async function subscribeToNewsletter(
  payload: Payload,
  email: string,
  locale: Locale,
): Promise<void> {
  const { totalDocs } = await payload.count({
    collection: 'newsletter-subscribers',
    where: { email: { equals: email } },
  })
  if (totalDocs > 0) return
  await payload.create({
    collection: 'newsletter-subscribers',
    data: { email, locale, consentedAt: new Date().toISOString() },
  })
}

export async function isEmailTaken(payload: Payload, email: string): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: 'customers',
    where: { email: { equals: email } },
  })
  return totalDocs > 0
}

export async function createCustomer(payload: Payload, input: SignupInput): Promise<number> {
  const customer = await payload.create({
    collection: 'customers',
    data: {
      email: input.email,
      password: input.password,
      name: input.name,
      accountType: input.accountType,
      company: input.accountType === 'company' ? input.company : '',
      phone: input.phone,
      locale: input.locale,
      newsletter: input.newsletter,
      termsAcceptedAt: new Date().toISOString(),
    },
  })
  if (input.newsletter) await subscribeToNewsletter(payload, input.email, input.locale)
  return customer.id
}

async function findCustomerId(
  payload: Payload,
  where: { googleId: { equals: string } } | { email: { equals: string } },
): Promise<number | null> {
  const { docs } = await payload.find({
    collection: 'customers',
    where,
    limit: 1,
    depth: 0,
    select: { email: true },
  })
  return docs[0]?.id ?? null
}

export async function customerForGoogle(
  payload: Payload,
  identity: GoogleIdentity,
  locale: Locale,
): Promise<number> {
  const linked = await findCustomerId(payload, { googleId: { equals: identity.subject } })
  if (linked) return linked
  const existing = await findCustomerId(payload, { email: { equals: identity.email } })
  if (existing) {
    await payload.update({
      collection: 'customers',
      id: existing,
      data: { googleId: identity.subject },
    })
    return existing
  }
  const customer = await payload.create({
    collection: 'customers',
    data: {
      email: identity.email,
      password: randomBytes(32).toString('base64url'),
      name: identity.name ?? identity.email.split('@')[0] ?? identity.email,
      accountType: 'person',
      locale,
      googleId: identity.subject,
      termsAcceptedAt: new Date().toISOString(),
    },
  })
  return customer.id
}
