import { BlockList, isIP } from 'node:net'

export const CLIENT_ADDRESS_HEADER = 'x-printhub-client-address'
const UNIDENTIFIED = 'unidentified'

function normalize(address) {
  const trimmed = String(address ?? '').trim()
  return trimmed.toLowerCase().startsWith('::ffff:') && isIP(trimmed.slice(7)) === 4
    ? trimmed.slice(7)
    : trimmed
}

export function trustedProxies(setting = '') {
  const list = new BlockList()
  for (const entry of setting
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)) {
    const [address, prefix] = entry.split('/')
    const family = isIP(address)
    if (family === 0) throw new Error(`TRUSTED_PROXIES contains an invalid address: ${entry}`)
    const type = family === 6 ? 'ipv6' : 'ipv4'
    if (prefix === undefined) list.addAddress(address, type)
    else list.addSubnet(address, Number(prefix), type)
  }
  return list
}

function isTrusted(proxies, address) {
  const family = isIP(address)
  return family !== 0 && proxies.check(address, family === 6 ? 'ipv6' : 'ipv4')
}

export function resolveClientAddress(socketAddress, forwardedFor, proxies) {
  const forwarded = String(forwardedFor ?? '')
    .split(',')
    .map(normalize)
    .filter(Boolean)
    .reverse()
  const chain = [normalize(socketAddress), ...forwarded]
  let index = 0
  while (index < chain.length - 1 && isTrusted(proxies, chain[index])) index += 1
  return isIP(chain[index]) ? chain[index] : UNIDENTIFIED
}
