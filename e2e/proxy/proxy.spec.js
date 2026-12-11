import { execFileSync } from 'node:child_process'
import http from 'node:http'
import { expect, request, test } from '@playwright/test'
import { formHeaders, resetProtection, testDatabaseContainer } from '../support/forms.js'
import { createPdf } from '../support/pdf.js'
import { BASE_URL, credentialsFor, staffApi } from '../support/staff.js'

const PROXY_URL = process.env.PROXY_URL
const ADDRESS_LIMIT = 30

test.beforeEach(() => resetProtection())

function proxyApi(headers = {}) {
  return request.newContext({
    baseURL: PROXY_URL,
    extraHTTPHeaders: { Origin: BASE_URL, ...headers },
  })
}

function rawPost(path, headers, chunks) {
  return new Promise((resolve, reject) => {
    const outgoing = http.request(
      new URL(path, PROXY_URL),
      { method: 'POST', headers },
      (response) => {
        response.resume()
        response.on('end', () => resolve(response.statusCode))
      },
    )
    outgoing.on('error', reject)
    for (const chunk of chunks) outgoing.write(chunk)
    outgoing.end()
  })
}

const wrongLogin = (api, index, headers = {}) =>
  api.post('/api/users/login', {
    headers,
    data: { email: `nobody-${index}@ci.printhub.test`, password: 'wrong-password-1' },
  })

test('forwarded headers sent by a visitor do not create new allowances', async () => {
  const api = await proxyApi()
  for (let attempt = 0; attempt < ADDRESS_LIMIT; attempt += 1) {
    const spoofed = {
      'X-Forwarded-For': `198.51.100.${attempt + 1}`,
      'X-Real-IP': `198.51.100.${attempt + 1}`,
      'X-PrintHub-Client-Address': `203.0.113.${attempt + 1}`,
    }
    expect((await wrongLogin(api, attempt, spoofed)).status()).toBe(401)
  }
  const spoofed = { 'X-Forwarded-For': '192.0.2.200', 'X-PrintHub-Client-Address': '192.0.2.201' }
  expect((await wrongLogin(api, 'last', spoofed)).status()).toBe(429)
  const fresh = await proxyApi()
  expect((await wrongLogin(fresh, 'fresh')).status()).toBe(429)
})

function loginFromInsideProxy(index) {
  const container = testDatabaseContainer().replace(/-database-1$/, '-proxy-1')
  const body = JSON.stringify({ email: `inside-${index}@ci.printhub.test`, password: 'wrong-1' })
  try {
    execFileSync(
      'docker',
      [
        'exec',
        container,
        'wget',
        '-q',
        '-O',
        '/dev/null',
        '--header',
        'Content-Type: application/json',
        '--header',
        `Origin: ${BASE_URL}`,
        '--post-data',
        body,
        'http://127.0.0.1:8080/api/users/login',
      ],
      { stdio: 'pipe' },
    )
    return 200
  } catch (error) {
    const match = String(error.stderr).match(/HTTP\/1\.\d (\d{3})/)
    return match ? Number(match[1]) : 0
  }
}

test('the application tells apart two visitors behind the proxy', async () => {
  for (let attempt = 0; attempt < ADDRESS_LIMIT; attempt += 1) {
    expect(loginFromInsideProxy(attempt)).toBe(401)
  }
  expect(loginFromInsideProxy('last')).toBe(429)
  const outside = await proxyApi()
  expect((await wrongLogin(outside, 'outside')).status()).toBe(401)
})

test('staff sign in and use the API through the proxy', async () => {
  const api = await proxyApi()
  const { email, password } = credentialsFor('admin')
  const login = await api.post('/api/users/login', { data: { email, password } })
  expect(login.status()).toBe(200)
  const cookies = login.headers()['set-cookie'] ?? ''
  expect(cookies).toContain('payload-token')
  expect(cookies).toContain('printhub-device-users')
  const me = await (await api.get('/api/users/me')).json()
  expect(me.user.email).toBe(email)
  expect((await api.post('/api/users/logout')).status()).toBe(200)
})

test('an ordinary quote upload passes through the proxy intact', async () => {
  const api = await proxyApi()
  const admin = await staffApi('admin')
  const plan = createPdf(3 * 1024 * 1024)
  const form = new FormData()
  form.set('kind', 'quote')
  form.set('submissionKey', crypto.randomUUID())
  form.set('locale', 'fr')
  form.set('name', 'Client proxy')
  form.set('contact', 'proxy@ci.printhub.test')
  form.append('attachments', new Blob([plan], { type: 'application/pdf' }), 'plan.pdf')
  const response = await api.post('/forms/quote', {
    headers: await formHeaders(api, 'quote'),
    multipart: form,
  })
  expect(response.status()).toBe(201)
  const { reference } = await response.json()
  const { docs } = await (
    await admin.get(`/api/quote-requests?where[reference][equals]=${reference}&depth=0`)
  ).json()
  const artwork = await (
    await admin.get(`/api/enquiry-artwork?where[quote][equals]=${docs[0].id}&depth=0`)
  ).json()
  expect(artwork.docs.map((doc) => doc.filesize)).toEqual([plan.length])
  await admin.delete(`/api/quote-requests/${docs[0].id}`)
})

test('body limits and framing are enforced behind the proxy', async () => {
  const json = { Origin: BASE_URL, 'Content-Type': 'application/json' }
  const huge = { ...json, 'Content-Length': String(70 * 1024 * 1024) }
  expect(await rawPost('/forms/quote', huge, [])).toBe(413)
  const body = JSON.stringify({ email: 'a@b.ma', password: 'x'.repeat(20 * 1024) })
  const login = { ...json, 'Content-Length': String(Buffer.byteLength(body)) }
  expect(await rawPost('/api/users/login', login, [body])).toBe(413)
  const chunked = { ...json, 'Transfer-Encoding': 'chunked' }
  expect(await rawPost('/forms/newsletter', chunked, ['{"email":', '"a@b.ma"}'])).toBe(411)
})
