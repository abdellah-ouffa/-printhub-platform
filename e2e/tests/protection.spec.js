import http from 'node:http'
import { expect, request, test } from '@playwright/test'
import { formHeaders, formToken, resetProtection } from '../support/forms.js'
import { createPdf } from '../support/pdf.js'
import { BASE_URL, credentialsFor, staffApi, uniqueName, visitorApi } from '../support/staff.js'

const SECOND_INSTANCE = process.env.SECOND_INSTANCE_URL
const PASSWORD = 'Imprimerie2026'
const ADDRESS_LIMIT = 30
const ACCOUNT_LIMIT = 5

test.beforeEach(() => resetProtection())

const emailFor = (label) => `${uniqueName(label).replace(/\s+/g, '-').toLowerCase()}@example.com`

const reviewData = (name) => ({
  rating: 5,
  name,
  comment: 'Un service rapide et soigné, je recommande vivement.',
  publicationConsent: true,
  locale: 'fr',
})

const signupData = (email) => ({
  accountType: 'person',
  name: 'Client Essai',
  email,
  password: PASSWORD,
  terms: true,
  locale: 'fr',
})

async function removeReviews(admin, name) {
  const query = `where[name][equals]=${encodeURIComponent(name)}&depth=0`
  const { docs } = await (await admin.get(`/api/reviews?${query}`)).json()
  for (const review of docs) await admin.delete(`/api/reviews/${review.id}`)
  return docs.length
}

async function removeCustomer(admin, email) {
  const query = `where[email][equals]=${encodeURIComponent(email)}&depth=0`
  const { docs } = await (await admin.get(`/api/customers?${query}`)).json()
  for (const customer of docs) await admin.delete(`/api/customers/${customer.id}`)
}

async function signUp(email) {
  const api = await visitorApi()
  const response = await api.post('/forms/signup', {
    headers: await formHeaders(api, 'signup'),
    data: signupData(email),
  })
  expect(response.status()).toBe(201)
  return api
}

async function customerLogin(api, email, password) {
  return api.post('/forms/login', {
    headers: await formHeaders(api, 'login'),
    data: { email, password },
  })
}

function staffLogin(api, email, password = 'wrong-password-1') {
  return api.post('/api/users/login', { data: { email, password } })
}

function rawPost(path, headers, chunks) {
  return new Promise((resolve, reject) => {
    const target = new URL(path, BASE_URL)
    let status = null
    const outgoing = http.request(target, { method: 'POST', headers }, (response) => {
      status = response.statusCode
      response.resume()
      response.on('end', () => resolve(status))
    })
    outgoing.on('error', (error) => (status === null ? reject(error) : resolve(status)))
    for (const chunk of chunks) outgoing.write(chunk)
    outgoing.end()
  })
}

test('native Payload endpoints cannot bypass the protected forms', async () => {
  const admin = await staffApi('admin')
  const email = emailFor('native')
  await signUp(email)
  const visitor = await visitorApi()

  const native = await visitor.post('/api/customers/login', { data: { email, password: PASSWORD } })
  expect(native.status()).toBe(403)
  expect(native.headers()['set-cookie'] ?? '').not.toContain('payload-token')
  const recovery = await visitor.post('/api/customers/forgot-password', { data: { email } })
  expect(recovery.status()).toBe(403)

  for (const collection of ['customers', 'reviews', 'newsletter-subscribers', 'quote-requests']) {
    const created = await visitor.post(`/api/${collection}`, { data: {} })
    expect(created.status(), collection).toBe(403)
  }
  expect((await visitor.post('/api/graphql', { data: { query: '{ __typename }' } })).ok()).toBe(
    false,
  )
  await removeCustomer(admin, email)
})

test('form tokens are required, bound to one form, ripe and single-use', async () => {
  const admin = await staffApi('admin')
  const visitor = await visitorApi()
  const name = uniqueName('Jeton')
  const post = (headers, data = reviewData(name)) =>
    visitor.post('/forms/review', { headers, data })

  const missing = await post({})
  expect(missing.status()).toBe(403)
  expect(missing.headers()['x-form-token-renew']).toBe('1')

  const token = await formToken(visitor, 'review')
  const tampered = `${token.slice(0, -2)}${token.endsWith('AA') ? 'BB' : 'AA'}`
  expect((await post({ 'x-form-token': tampered })).status()).toBe(403)
  const otherForm = await formToken(visitor, 'newsletter')
  expect((await post({ 'x-form-token': otherForm })).status()).toBe(403)
  const unripe = await formToken(visitor, 'review', { ripe: false })
  expect((await post({ 'x-form-token': unripe })).status()).toBe(403)

  const trap = await post(
    { 'x-form-token': token },
    { ...reviewData(name), website: 'spam.example' },
  )
  expect(trap.status()).toBe(422)
  expect((await post({ 'x-form-token': token })).status()).toBe(201)
  const replay = await post({ 'x-form-token': token })
  expect(replay.status()).toBe(403)
  expect(replay.headers()['x-form-token-renew']).toBe('1')
  expect(await removeReviews(admin, name)).toBe(1)
})

test('parallel submissions with one token save exactly once', async () => {
  const admin = await staffApi('admin')
  const visitor = await visitorApi()
  const name = uniqueName('Parallele')
  const headers = await formHeaders(visitor, 'review')
  const responses = await Promise.all(
    Array.from({ length: 6 }, () =>
      visitor.post('/forms/review', { headers, data: reviewData(name) }),
    ),
  )
  const statuses = responses.map((response) => response.status())
  expect(statuses.filter((status) => status === 201)).toHaveLength(1)
  expect(
    statuses.filter((status) => status !== 201).every((status) => [403, 429].includes(status)),
  ).toBe(true)
  expect(await removeReviews(admin, name)).toBe(1)
})

test('a quote retry may reuse its token but another quote may not', async () => {
  const admin = await staffApi('admin')
  const visitor = await visitorApi()
  const headers = await formHeaders(visitor, 'quote')
  const fields = (submissionKey) => ({
    kind: 'quote',
    submissionKey,
    locale: 'fr',
    name: 'Client essai',
    contact: 'client@example.test',
  })
  const key = crypto.randomUUID()
  const first = await visitor.post('/forms/quote', { headers, multipart: fields(key) })
  const retry = await visitor.post('/forms/quote', { headers, multipart: fields(key) })
  expect(first.status()).toBe(201)
  expect(retry.status()).toBe(201)
  const { reference } = await first.json()
  expect((await retry.json()).reference).toBe(reference)
  const other = await visitor.post('/forms/quote', {
    headers,
    multipart: fields(crypto.randomUUID()),
  })
  expect(other.status()).toBe(403)
  const query = `where[reference][equals]=${reference}&depth=0`
  const { docs } = await (await admin.get(`/api/quote-requests?${query}`)).json()
  expect(docs).toHaveLength(1)
  await admin.delete(`/api/quote-requests/${docs[0].id}`)
})

test('a quote with more than 10 MB of attachments arrives whole', async () => {
  const admin = await staffApi('admin')
  const visitor = await visitorApi()
  const file = (name) => ({ name, mimeType: 'application/pdf', buffer: createPdf(6 * 1024 * 1024) })
  const [first, second] = [file('plan-a.pdf'), file('plan-b.pdf')]
  const multipart = new FormData()
  multipart.set('kind', 'quote')
  multipart.set('submissionKey', crypto.randomUUID())
  multipart.set('locale', 'fr')
  multipart.set('name', 'Client essai')
  multipart.set('contact', 'client@example.test')
  for (const { name, mimeType, buffer } of [first, second]) {
    multipart.append('attachments', new Blob([buffer], { type: mimeType }), name)
  }
  const response = await visitor.post('/forms/quote', {
    headers: await formHeaders(visitor, 'quote'),
    multipart,
  })
  expect(response.status()).toBe(201)
  const { reference } = await response.json()
  const { docs } = await (
    await admin.get(`/api/quote-requests?where[reference][equals]=${reference}&depth=0`)
  ).json()
  const artwork = await (
    await admin.get(`/api/enquiry-artwork?where[quote][equals]=${docs[0].id}&depth=0`)
  ).json()
  expect(artwork.docs.map((doc) => doc.filesize)).toEqual([
    first.buffer.length,
    second.buffer.length,
  ])
  await admin.delete(`/api/quote-requests/${docs[0].id}`)
})

test('account limits do not lock out the owner on a known device', async () => {
  const admin = await staffApi('admin')
  const email = emailFor('cible')
  const owner = await signUp(email)
  const attacker = await visitorApi()

  for (let attempt = 1; attempt <= ACCOUNT_LIMIT; attempt += 1) {
    expect((await customerLogin(attacker, email, `Mauvais${attempt}234`)).status()).toBe(401)
  }
  const throttled = await customerLogin(attacker, email, PASSWORD)
  expect(throttled.status()).toBe(429)
  expect(await throttled.json()).toEqual({ error: 'too-many-requests' })

  const otherAccount = await customerLogin(attacker, emailFor('autre'), 'Mauvais1234')
  expect(otherAccount.status()).toBe(401)
  expect((await customerLogin(owner, email, PASSWORD)).status()).toBe(200)
  await removeCustomer(admin, email)
})

test('staff login limits are per account and per address, and forged headers do not help', async () => {
  const known = await staffApi('admin')
  const { email } = credentialsFor('admin')
  const attacker = await visitorApi()

  for (let attempt = 1; attempt <= ACCOUNT_LIMIT; attempt += 1) {
    expect((await staffLogin(attacker, email)).status()).toBe(401)
  }
  expect((await staffLogin(attacker, email, credentialsFor('admin').password)).status()).toBe(429)
  expect((await staffLogin(known, email, credentialsFor('admin').password)).status()).toBe(200)

  for (let attempt = 1; attempt <= ADDRESS_LIMIT - ACCOUNT_LIMIT - 3; attempt += 1) {
    expect((await staffLogin(attacker, emailFor(`adresse-${attempt}`))).status()).toBe(401)
  }
  expect((await staffLogin(attacker, emailFor('derniere'))).status()).toBe(429)
  const forged = await attacker.post('/api/users/login', {
    headers: {
      'X-Forwarded-For': '198.51.100.23',
      'X-Real-IP': '198.51.100.24',
      'X-PrintHub-Client-Address': '198.51.100.25',
    },
    data: { email: emailFor('masque'), password: 'wrong-password-1' },
  })
  expect(forged.status()).toBe(429)
  const fresh = await visitorApi()
  expect((await staffLogin(fresh, credentialsFor('editor').email)).status()).toBe(429)
})

test('oversized and unframed requests are refused before parsing', async () => {
  const visitor = await visitorApi()
  const large = { ...reviewData('Grand'), comment: 'x'.repeat(20 * 1024) }
  const tooLargeForm = await visitor.post('/forms/review', {
    headers: await formHeaders(visitor, 'review'),
    data: large,
  })
  expect(tooLargeForm.status()).toBe(413)
  const loginPadding = { email: 'a@example.com', password: 'x'.repeat(20 * 1024) }
  expect((await visitor.post('/api/users/login', { data: loginPadding })).status()).toBe(413)
  const origin = { Origin: BASE_URL, 'Content-Type': 'application/json' }
  const article = JSON.stringify({ title: 'x'.repeat(3 * 1024 * 1024) })
  const sized = { ...origin, 'Content-Length': String(Buffer.byteLength(article)) }
  expect(await rawPost('/api/articles', sized, [article])).toBe(413)

  const chunked = { ...origin, 'Transfer-Encoding': 'chunked' }
  expect(await rawPost('/forms/newsletter', chunked, ['{"email":', '"a@b.ma"}'])).toBe(411)
  expect(await rawPost('/api/users/login', chunked, ['{"email":', '"a@b.ma"}'])).toBe(411)
  const declared = { ...origin, 'Content-Length': String(70 * 1024 * 1024) }
  expect(await rawPost('/forms/quote', declared, [])).toBe(413)
})

test('protected forms keep working with an ordinary browser', async ({ page }) => {
  const admin = await staffApi('admin')
  const name = uniqueName('Navigateur')
  await page.goto('/fr')
  await page.locator('.avis-fab').click()
  const dialog = page.locator('dialog.avis')
  await dialog.locator('label[for="avis-note-5"]').click()
  await dialog.locator('#review-name').fill(name)
  await dialog.locator('#review-comment').fill('Un accueil attentif et des impressions parfaites.')
  await dialog.locator('input[name="consent"]').check()
  await dialog.getByRole('button', { name: 'Envoyer mon avis' }).click()
  await expect(dialog.locator('.avis__thanks')).toBeVisible()
  expect(await removeReviews(admin, name)).toBe(1)
})

test('two application instances share the same limits', async () => {
  test.skip(!SECOND_INSTANCE, 'Set SECOND_INSTANCE_URL to a second application instance.')
  const instances = [
    await visitorApi(),
    await request.newContext({ baseURL: SECOND_INSTANCE, extraHTTPHeaders: { Origin: BASE_URL } }),
  ]
  for (let attempt = 0; attempt < ADDRESS_LIMIT; attempt += 1) {
    const api = instances[attempt % 2]
    expect((await staffLogin(api, emailFor(`instance-${attempt}`))).status()).toBe(401)
  }
  for (const api of instances) {
    expect((await staffLogin(api, emailFor('instance-fin'))).status()).toBe(429)
  }
})
