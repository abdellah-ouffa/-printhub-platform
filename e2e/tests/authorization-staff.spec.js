import { expect, test } from '@playwright/test'
import {
  apiWithCookie,
  assertCleanedUp,
  PASSWORD,
  readCustomer,
  removeCustomers,
  requireDisposableStack,
  sessionToken,
  signUp,
} from '../support/accounts.js'
import { formHeaders, resetProtection } from '../support/forms.js'
import { credentialsFor, staffApi, uniqueName, visitorApi } from '../support/staff.js'

const emails = []
let admin
let customer

test.beforeAll(async () => {
  requireDisposableStack()
  resetProtection()
  admin = await staffApi('admin')
  customer = await signUp('Session')
  emails.push(customer.email)
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  assertCleanedUp(await removeCustomers(admin, emails))
})

async function me(api, collection) {
  return (await (await api.get(`/api/${collection}/me`)).json()).user
}

async function staffRecord(role) {
  const api = await staffApi(role)
  return { api, user: await me(api, 'users') }
}

test('customer credentials and sessions never reach staff areas', async () => {
  const visitor = await visitorApi()
  const login = await visitor.post('/api/users/login', {
    data: { email: customer.email, password: PASSWORD },
  })
  expect(login.status()).toBe(401)
  expect((await login.json()).token).toBeUndefined()
  expect(await sessionToken(visitor)).toBeNull()

  const api = customer.api
  expect(await me(api, 'users')).toBeNull()
  expect((await me(api, 'customers')).email).toBe(customer.email)
  for (const path of [
    '/api/users',
    '/api/services',
    '/api/globals/business-settings',
    '/api/newsletter-subscribers',
    '/api/reviews',
  ]) {
    expect((await api.get(path)).status(), path).toBe(403)
  }
  const promoted = await api.post('/api/users', {
    data: { email: customer.email, password: PASSWORD, name: 'Client', role: 'admin' },
  })
  expect(promoted.status()).toBe(403)
  const query = `where[email][equals]=${encodeURIComponent(customer.email)}`
  expect((await (await admin.get(`/api/users?${query}`)).json()).totalDocs).toBe(0)

  const preview = await api.get('/preview?collection=services', { maxRedirects: 0 })
  expect(preview.status()).toBe(403)
  expect(preview.headers()['set-cookie'] ?? '').not.toContain('__prerender_bypass')

  const bearer = await apiWithCookie(null, { Authorization: `JWT ${await sessionToken(api)}` })
  expect(await me(bearer, 'users')).toBeNull()
  expect((await bearer.get('/api/quote-requests')).status()).toBe(403)
})

test('staff credentials do not open a customer session', async () => {
  const visitor = await visitorApi()
  const response = await visitor.post('/forms/login', {
    headers: await formHeaders(visitor, 'login'),
    data: credentialsFor('sales'),
  })
  expect(response.status()).toBe(401)
  expect(await sessionToken(visitor)).toBeNull()
  const sales = await staffApi('sales')
  expect(await me(sales, 'customers')).toBeNull()
  const page = await (await sales.get('/fr/account')).text()
  expect(page).toContain('signup__form')
})

test('staff cannot raise their own role or change other staff accounts', async () => {
  const { user: adminUser } = await staffRecord('admin')
  for (const role of ['editor', 'sales']) {
    const { api, user } = await staffRecord(role)
    await api.patch(`/api/users/${user.id}`, { data: { role: 'admin' } })
    expect((await (await admin.get(`/api/users/${user.id}`)).json()).role).toBe(role)

    const others = await (await api.get('/api/users?limit=100')).json()
    expect(others.docs.map((doc) => doc.id)).toEqual([user.id])
    const before = await (await admin.get(`/api/users/${adminUser.id}`)).json()
    const change = await api.patch(`/api/users/${adminUser.id}`, {
      data: { role: 'editor', name: 'Modifié' },
    })
    expect([403, 404]).toContain(change.status())
    const after = await (await admin.get(`/api/users/${adminUser.id}`)).json()
    expect(after).toMatchObject({ role: 'admin', name: before.name, updatedAt: before.updatedAt })

    const email = `${uniqueName(role).replace(/\s+/g, '-')}@ci.printhub.test`
    const created = await api.post('/api/users', {
      data: { email, password: PASSWORD, name: 'Nouveau', role: 'admin' },
    })
    expect(created.status()).toBe(403)
    const query = `where[email][equals]=${encodeURIComponent(email.toLowerCase())}`
    expect((await (await admin.get(`/api/users?${query}`)).json()).totalDocs).toBe(0)
  }
})

test('content editors cannot read or change customer accounts', async () => {
  const editor = await staffApi('editor')
  const before = await readCustomer(admin, customer.id)
  const list = await editor.get('/api/customers?depth=0')
  expect(list.status()).toBe(403)
  expect(await list.text()).not.toContain(customer.email)
  const record = await editor.get(`/api/customers/${customer.id}?depth=0`)
  expect(record.status()).toBe(403)
  expect(await record.text()).not.toContain(customer.email)
  const change = await editor.patch(`/api/customers/${customer.id}`, { data: { name: 'Éditeur' } })
  expect(change.status()).toBe(403)
  expect(await readCustomer(admin, customer.id)).toMatchObject({
    name: before.name,
    updatedAt: before.updatedAt,
  })
  const sales = await staffApi('sales')
  const visible = await (await sales.get(`/api/customers/${customer.id}?depth=0`)).json()
  expect(visible.email).toBe(customer.email)
})

test('normal staff work still succeeds for each role', async () => {
  const email = `${uniqueName('equipe').replace(/\s+/g, '-')}@ci.printhub.test`.toLowerCase()
  const created = await admin.post('/api/users', {
    data: { email, password: `${PASSWORD}x`, name: 'Commercial temporaire', role: 'sales' },
  })
  expect(created.status()).toBe(201)
  const { doc } = await created.json()
  try {
    const temporary = await visitorApi()
    const login = await temporary.post('/api/users/login', {
      data: { email, password: `${PASSWORD}x` },
    })
    expect(login.status()).toBe(200)
    expect((await me(temporary, 'users')).role).toBe('sales')
    expect((await temporary.get('/api/quote-requests?limit=1')).status()).toBe(200)
    expect((await temporary.get('/api/articles?limit=1')).status()).toBe(200)
    expect((await temporary.post('/api/articles', { data: { title: 'x' } })).status()).toBe(403)

    const { api: editor, user } = await staffRecord('editor')
    const renamed = await editor.patch(`/api/users/${user.id}`, { data: { name: 'Éditeur Essai' } })
    expect(renamed.status()).toBe(200)
    expect((await (await admin.get(`/api/users/${user.id}`)).json()).name).toBe('Éditeur Essai')
    await editor.patch(`/api/users/${user.id}`, { data: { name: user.name } })
  } finally {
    expect((await admin.delete(`/api/users/${doc.id}`)).ok()).toBe(true)
  }
})

test('a tampered or signed-out customer session is refused', async () => {
  const token = await sessionToken(customer.api)
  const [head, body, signature] = token.split('.')
  const flipped = `${signature.at(0) === 'A' ? 'B' : 'A'}${signature.slice(1)}`
  const tampered = await apiWithCookie(`payload-token=${head}.${body}.${flipped}`)
  expect(await me(tampered, 'customers')).toBeNull()
  expect(await (await tampered.get('/fr/account')).text()).not.toContain(customer.email)

  const visitor = await visitorApi()
  const login = await visitor.post('/forms/login', {
    headers: await formHeaders(visitor, 'login'),
    data: { email: customer.email, password: PASSWORD },
  })
  expect(login.status()).toBe(200)
  const signedIn = await sessionToken(visitor)
  expect((await me(visitor, 'customers')).email).toBe(customer.email)
  expect((await visitor.post('/api/customers/logout')).ok()).toBe(true)
  const replay = await apiWithCookie(`payload-token=${signedIn}`)
  expect(await me(replay, 'customers')).toBeNull()
  expect(await (await replay.get('/fr/account')).text()).not.toContain(customer.email)
})
