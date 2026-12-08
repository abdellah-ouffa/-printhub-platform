import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'
import { env } from '@/config/env'

const keys = new Map<string, Buffer>()

function keyFor(purpose: string): Buffer {
  const cached = keys.get(purpose)
  if (cached) return cached
  const key = Buffer.from(hkdfSync('sha256', env.PAYLOAD_SECRET, '', `printhub/${purpose}`, 32))
  keys.set(purpose, key)
  return key
}

export function sign(purpose: string, value: string): string {
  return createHmac('sha256', keyFor(purpose)).update(value).digest('base64url')
}

export function hasValidSignature(purpose: string, value: string, signature: string): boolean {
  const expected = Buffer.from(sign(purpose, value))
  const received = Buffer.from(signature)
  return expected.length === received.length && timingSafeEqual(expected, received)
}

export function pseudonym(scope: string, value: string): string {
  return sign('pseudonym', `${scope}\n${value}`).slice(0, 32)
}
