import { pseudonym } from './secrets'

export const CLIENT_ADDRESS_HEADER = 'x-printhub-client-address'
const UNIDENTIFIED = 'unidentified'

export function clientAddress(headers: Headers): string {
  return headers.get(CLIENT_ADDRESS_HEADER)?.trim() || UNIDENTIFIED
}

export function clientId(headers: Headers): string {
  return pseudonym('client', clientAddress(headers))
}
