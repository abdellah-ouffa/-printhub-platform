import { expect, test } from '@playwright/test'
import {
  assertCleanedUp,
  emailFor,
  PASSWORD,
  readCustomer,
  removeCustomers,
  requireDisposableStack,
  signUp,
} from '../support/accounts.js'
import { formHeaders, resetProtection } from '../support/forms.js'
import { staffApi, visitorApi } from '../support/staff.js'

const NEW_PASSWORD = 'Remplacement2026'
const emails = []
let admin

test.beforeAll(async () => {
  requireDisposableStack()
  resetProtection()
  admin = await staffApi('admin')
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  assertCleanedUp(await removeCustomers(admin, emails))
})

async function account(label) {
  const created = await signUp(label)
  emails.push(created.email)
  return created
}

async function signInStatus(email, password) {
  const visitor = await visitorApi()
  const response = await visitor.post('/forms/login', {
    headers: await formHeaders(visitor, 'login'),
    data: { email, password },
  })
  return response.status()
}

async function signedInEmail(api) {
  return (await (await api.get('/api/customers/me')).json()).user?.email ?? null
}

function unchanged(after, before) {
  expect(after).toMatchObject({
    name: before.name,
    email: before.email,
    phone: before.phone,
    newsletter: before.newsletter,
    updatedAt: before.updatedAt,
  })
}

test('sales read contact details but cannot change customer accounts', async () => {
  const sales = await staffApi('sales')
  const customer = await account('Ventes')
  const before = await readCustomer(admin, customer.id)
  for (const data of [
    { name: 'Changé par les ventes' },
    { email: emailFor('ventes-email') },
    { password: NEW_PASSWORD },
    { name: 'Mixte', password: NEW_PASSWORD },
  ]) {
    const response = await sales.patch(`/api/customers/${customer.id}`, { data })
    expect(response.status(), JSON.stringify(data)).toBe(403)
  }
  const bulk = await sales.patch(`/api/customers?where[id][equals]=${customer.id}`, {
    data: { name: 'Lot', password: NEW_PASSWORD },
  })
  expect(bulk.ok()).toBe(false)
  expect((await sales.delete(`/api/customers/${customer.id}`)).ok()).toBe(false)
  unchanged(await readCustomer(admin, customer.id), before)
  expect(await signInStatus(customer.email, PASSWORD)).toBe(200)
  expect(await signInStatus(customer.email, NEW_PASSWORD)).toBe(401)

  const seen = await (await sales.get(`/api/customers/${customer.id}?depth=0`)).json()
  expect(seen).toMatchObject({ email: customer.email, phone: before.phone, name: before.name })
  expect(Object.keys(seen)).not.toContain('googleId')
  expect(Object.keys(before)).toContain('googleId')
})

test('a customer cannot change their own credentials, sessions or identity', async () => {
  const customer = await account('Soi')
  const before = await readCustomer(admin, customer.id)
  const own = `/api/customers/${customer.id}`
  for (const data of [
    { email: emailFor('nouvel-email') },
    { password: NEW_PASSWORD },
    { name: 'Mixte', email: emailFor('mixte') },
    { name: 'Mixte', password: NEW_PASSWORD },
    { sessions: [] },
    { salt: 'sel', hash: 'empreinte' },
    { resetPasswordToken: 'jeton', resetPasswordExpiration: '2099-01-01T00:00:00.000Z' },
    { loginAttempts: 0, lockUntil: null },
    { googleId: 'google-forged' },
    { newsletter: true },
  ]) {
    const response = await customer.api.patch(own, { data })
    expect(response.status(), JSON.stringify(data)).toBe(403)
  }
  for (const where of [`where[id][equals]=${customer.id}`, 'where[email][exists]=true']) {
    const bulk = await customer.api.patch(`/api/customers?${where}`, {
      data: { name: 'Lot', password: NEW_PASSWORD, email: emailFor('lot') },
    })
    expect(bulk.status(), where).toBe(403)
  }
  unchanged(await readCustomer(admin, customer.id), before)
  expect(await signedInEmail(customer.api)).toBe(customer.email)
  expect(await signInStatus(customer.email, PASSWORD)).toBe(200)
  expect(await signInStatus(customer.email, NEW_PASSWORD)).toBe(401)

  const visitor = await visitorApi()
  const forgot = await visitor.post('/api/customers/forgot-password', {
    data: { email: customer.email },
  })
  expect(forgot.status()).toBe(403)
  const reset = await visitor.post('/api/customers/reset-password', {
    data: { token: 'jeton', password: NEW_PASSWORD },
  })
  expect(reset.status()).toBe(403)
  unchanged(await readCustomer(admin, customer.id), before)
})

test("a customer cannot change another customer's credentials", async () => {
  const [first, second] = [await account('Premier'), await account('Second')]
  const before = await readCustomer(admin, second.id)
  for (const data of [{ password: NEW_PASSWORD }, { email: emailFor('vol') }]) {
    const direct = await first.api.patch(`/api/customers/${second.id}`, { data })
    expect([403, 404]).toContain(direct.status())
  }
  const bulk = await first.api.patch(`/api/customers?where[id][equals]=${second.id}`, {
    data: { password: NEW_PASSWORD },
  })
  expect(((await bulk.json()).docs ?? []).map((doc) => doc.id)).not.toContain(second.id)
  unchanged(await readCustomer(admin, second.id), before)
  expect(await signInStatus(second.email, PASSWORD)).toBe(200)
  expect(await signInStatus(second.email, NEW_PASSWORD)).toBe(401)
})

test('a customer can still edit the approved profile fields', async () => {
  const customer = await account('Profil')
  const data = {
    name: 'Profil Modifié',
    accountType: 'company',
    company: 'Atlas Impression',
    phone: '+212 5 22 33 44 55',
    locale: 'ar',
  }
  const response = await customer.api.patch(`/api/customers/${customer.id}`, { data })
  expect(response.status()).toBe(200)
  const saved = await readCustomer(admin, customer.id)
  expect(saved).toMatchObject({ ...data, email: customer.email })
  expect(await signedInEmail(customer.api)).toBe(customer.email)
})

test('administrators can still correct an account and reset its credentials', async () => {
  const customer = await account('Correction')
  const email = emailFor('corrige')
  emails.push(email)
  const response = await admin.patch(`/api/customers/${customer.id}`, {
    data: { name: 'Nom Corrigé', email, password: NEW_PASSWORD },
  })
  expect(response.status()).toBe(200)
  expect(await readCustomer(admin, customer.id)).toMatchObject({ name: 'Nom Corrigé', email })
  expect(await signedInEmail(customer.api)).toBeNull()
  expect(await signInStatus(email, NEW_PASSWORD)).toBe(200)
  expect(await signInStatus(email, PASSWORD)).toBe(401)
  expect(await signInStatus(customer.email, PASSWORD)).toBe(401)
})
