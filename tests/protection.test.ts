import { BlockList } from 'node:net'
import { describe, expect, it } from 'vitest'
import {
  CLIENT_ADDRESS_HEADER,
  resolveClientAddress,
  trustedProxies,
} from '../docker/client-address.mjs'
import { REQUEST_LIMITS, requestProblem } from '../docker/request-limits.mjs'
import { readBoundedBody } from '@/domains/protection/boundedBody'
import { CLIENT_ADDRESS_HEADER as APP_HEADER } from '@/domains/protection/clientAddress'
import { issueDeviceCookie, knownDevice } from '@/domains/protection/deviceCookie'
import {
  FORM_TOKEN_MAX_AGE_MS,
  FORM_TOKEN_MIN_AGE_MS,
} from '@/domains/protection/formTokenProtocol'
import { issueFormToken, readFormToken } from '@/domains/protection/formTokens'
import { createGate, GateClosedError } from '@/domains/protection/gate'
import { BODY_LIMITS } from '@/domains/protection/rules'

const NOW = Date.UTC(2026, 11, 8, 10)
const later = (ms: number) => NOW + ms

describe('form tokens', () => {
  it('accepts a token for its purpose inside the allowed age', () => {
    const token = issueFormToken('quote', NOW)
    const read = readFormToken(token, 'quote', later(FORM_TOKEN_MIN_AGE_MS))
    expect(read).toMatchObject({ expiresAt: new Date(NOW + FORM_TOKEN_MAX_AGE_MS) })
  })

  it('gives every token its own identity', () => {
    const first = readFormToken(issueFormToken('review', NOW), 'review', later(5000))
    const second = readFormToken(issueFormToken('review', NOW), 'review', later(5000))
    expect(typeof first === 'object' && typeof second === 'object').toBe(true)
    expect(first).not.toEqual(second)
  })

  it('refuses missing, tampered, foreign-purpose, early and expired tokens', () => {
    const token = issueFormToken('signup', NOW)
    const [version, purpose, issued, nonce, signature] = token.split('.')
    const earlier = (NOW - 60_000).toString(36)
    expect(readFormToken(null, 'signup', later(5000))).toBe('missing')
    expect(readFormToken(`${token}x`, 'signup', later(5000))).toBe('invalid')
    expect(
      readFormToken([version, purpose, earlier, nonce, signature].join('.'), 'signup', later(5000)),
    ).toBe('invalid')
    expect(
      readFormToken([version, 'login', issued, nonce, signature].join('.'), 'login', later(5000)),
    ).toBe('invalid')
    expect(readFormToken(token, 'login', later(5000))).toBe('invalid')
    expect(readFormToken(`${token}.extra`, 'signup', later(5000))).toBe('invalid')
    expect(readFormToken('x'.repeat(400), 'signup', later(5000))).toBe('invalid')
    expect(readFormToken(token, 'signup', later(FORM_TOKEN_MIN_AGE_MS - 1))).toBe('early')
    expect(readFormToken(token, 'signup', later(FORM_TOKEN_MAX_AGE_MS + 1))).toBe('expired')
  })
})

describe('known device cookie', () => {
  const valueOf = (cookie: string) => cookie.split(';')[0] ?? ''

  it('recognises the device only for the account that signed in', () => {
    const cookie = valueOf(issueDeviceCookie('customers', 'salma@example.ma', NOW))
    expect(knownDevice(cookie, 'customers', 'salma@example.ma', later(1000))).toMatch(/^[\w-]+$/)
    expect(knownDevice(cookie, 'customers', 'other@example.ma', later(1000))).toBeNull()
    expect(knownDevice(cookie, 'users', 'salma@example.ma', later(1000))).toBeNull()
  })

  it('refuses tampered and expired device cookies', () => {
    const cookie = valueOf(issueDeviceCookie('users', 'admin@example.ma', NOW))
    expect(knownDevice(`${cookie}x`, 'users', 'admin@example.ma', later(1000))).toBeNull()
    const yearLater = later(181 * 24 * 60 * 60 * 1000)
    expect(knownDevice(cookie, 'users', 'admin@example.ma', yearLater)).toBeNull()
  })
})

describe('client address', () => {
  const proxies = trustedProxies('10.0.0.5, 172.16.0.0/12')

  it('uses the shared header name in the server and the application', () => {
    expect(CLIENT_ADDRESS_HEADER).toBe(APP_HEADER)
  })

  it('ignores forwarded headers sent by a client that is not a trusted proxy', () => {
    expect(resolveClientAddress('203.0.113.9', '198.51.100.1', proxies)).toBe('203.0.113.9')
    expect(resolveClientAddress('::ffff:203.0.113.9', '1.1.1.1', proxies)).toBe('203.0.113.9')
  })

  it('takes the first untrusted address added by trusted proxies', () => {
    const forged = '198.51.100.77, 203.0.113.9'
    expect(resolveClientAddress('10.0.0.5', forged, proxies)).toBe('203.0.113.9')
    expect(resolveClientAddress('10.0.0.5', '203.0.113.9, 172.18.0.2', proxies)).toBe('203.0.113.9')
    expect(resolveClientAddress('10.0.0.5', 'not-an-address', proxies)).toBe('unidentified')
    expect(resolveClientAddress('10.0.0.5', undefined, proxies)).toBe('10.0.0.5')
  })

  it('trusts nobody when no proxy is configured', () => {
    expect(trustedProxies('')).toBeInstanceOf(BlockList)
    expect(resolveClientAddress('10.0.0.5', '203.0.113.9', trustedProxies(''))).toBe('10.0.0.5')
    expect(() => trustedProxies('proxy.local')).toThrow()
  })
})

function streamOf(chunks: number, size: number, stall = false) {
  let sent = 0
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (sent === chunks) {
        if (stall) return new Promise(() => undefined)
        controller.close()
        return
      }
      sent += 1
      controller.enqueue(new Uint8Array(size))
    },
  })
}

function upload(body: ReadableStream<Uint8Array>, declared: string | null) {
  const headers = new Headers()
  if (declared !== null) headers.set('content-length', declared)
  return new Request('http://localhost/forms/review', {
    method: 'POST',
    headers,
    body,
    duplex: 'half',
  } as RequestInit)
}

describe('bounded request bodies', () => {
  it('reads a body inside the limit', async () => {
    const body = await readBoundedBody(upload(streamOf(2, 100), '200'), 1000, 1000)
    expect(body).toBeInstanceOf(Uint8Array)
    expect((body as Uint8Array).byteLength).toBe(200)
  })

  it('refuses a missing, invalid or oversized declared length before reading', async () => {
    expect(await readBoundedBody(upload(streamOf(1, 10), null), 1000, 1000)).toBe('length-required')
    expect(await readBoundedBody(upload(streamOf(1, 10), '1e3'), 1000, 1000)).toBe(
      'length-required',
    )
    expect(await readBoundedBody(upload(streamOf(1, 10), '5000'), 1000, 1000)).toBe('too-large')
  })

  it('stops reading when the real body grows past the limit', async () => {
    expect(await readBoundedBody(upload(streamOf(50, 100), '900'), 1000, 1000)).toBe('too-large')
  })

  it('stops waiting for a body that arrives too slowly', async () => {
    expect(await readBoundedBody(upload(streamOf(1, 10, true), '100'), 1000, 50)).toBe('too-slow')
  })
})

describe('gate', () => {
  it('limits concurrent work and refuses beyond the queue', async () => {
    const run = createGate({ concurrent: 1, queued: 1, waitMs: 1000 })
    let release = () => undefined as void
    const first = run(() => new Promise<void>((resolve) => (release = resolve)))
    const second = run(async () => 'second')
    await expect(run(async () => 'third')).rejects.toBeInstanceOf(GateClosedError)
    release()
    await first
    await expect(second).resolves.toBe('second')
  })

  it('gives up waiting after the wait limit', async () => {
    const run = createGate({ concurrent: 1, queued: 4, waitMs: 20 })
    const blocker = run(() => new Promise<void>((resolve) => setTimeout(resolve, 200)))
    await expect(run(async () => 'late')).rejects.toBeInstanceOf(GateClosedError)
    await blocker
  })
})

describe('request size limits at the server', () => {
  const post = (url: string, headers: Record<string, string>) =>
    requestProblem('POST', url, headers)

  it('matches the limits the application enforces while reading', () => {
    expect(REQUEST_LIMITS.form).toBe(BODY_LIMITS.json)
    expect(REQUEST_LIMITS.quote).toBe(BODY_LIMITS.quote)
  })

  it('requires a declared length on protected and API writes', () => {
    expect(post('/forms/newsletter', {})).toEqual({ status: 411, error: 'length-required' })
    expect(post('/api/users/login', { 'transfer-encoding': 'chunked' })).toMatchObject({
      status: 411,
    })
    expect(post('/api/articles', { 'content-length': '12abc' })).toMatchObject({ status: 411 })
  })

  it('applies the limit of each route', () => {
    const size = (bytes: number) => ({ 'content-length': String(bytes) })
    expect(post('/forms/review', size(REQUEST_LIMITS.form))).toBeNull()
    expect(post('/forms/review', size(REQUEST_LIMITS.form + 1))).toMatchObject({ status: 413 })
    expect(post('/api/customers/login?x=1', size(20_000))).toMatchObject({ status: 413 })
    expect(post('/forms/quote', size(REQUEST_LIMITS.quote))).toBeNull()
    expect(post('/forms/quote', size(REQUEST_LIMITS.quote + 1))).toMatchObject({ status: 413 })
    const upload = { ...size(REQUEST_LIMITS.upload), 'content-type': 'multipart/form-data; b=1' }
    expect(post('/api/media', upload)).toBeNull()
    expect(post('/api/articles', size(REQUEST_LIMITS.api + 1))).toMatchObject({ status: 413 })
  })

  it('leaves pages, reads and deletions alone', () => {
    expect(post('/fr/contact', {})).toBeNull()
    expect(requestProblem('GET', '/api/media', {})).toBeNull()
    expect(requestProblem('DELETE', '/api/reviews/4', {})).toBeNull()
  })
})
