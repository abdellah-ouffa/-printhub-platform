import { createLocalReq, getFieldsToSign, jwtSign, type Payload, type TypedUser } from 'payload'
import { addSessionToUser, generatePayloadCookie } from 'payload/shared'
import { customerUser } from '@/domains/identity/access'
import type { Customer } from '@/payload-types'

export function sessionCookie(payload: Payload, token: string): string {
  return generatePayloadCookie({
    collectionAuthConfig: payload.collections.customers.config.auth,
    cookiePrefix: payload.config.cookiePrefix,
    token,
  })
}

export async function startSession(payload: Payload, customerId: number): Promise<string> {
  const collectionConfig = payload.collections.customers.config
  const user = (await payload.db.findOne({
    collection: 'customers',
    where: { id: { equals: customerId } },
  })) as TypedUser | null
  if (!user) throw new Error('customer-missing')
  const req = await createLocalReq({}, payload)
  const { sid } = await addSessionToUser({ collectionConfig, payload, req, user })
  const fieldsToSign = getFieldsToSign({ collectionConfig, email: user.email, sid, user })
  const { token } = await jwtSign({
    fieldsToSign,
    secret: payload.secret,
    tokenExpiration: collectionConfig.auth.tokenExpiration,
  })
  return sessionCookie(payload, token)
}

export async function currentCustomer(
  payload: Payload,
  headers: Headers,
): Promise<Customer | null> {
  const { user } = await payload.auth({ headers })
  return customerUser({ user })
}
