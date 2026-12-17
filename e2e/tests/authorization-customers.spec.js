import { expect, test } from '@playwright/test'
import {
  artworkFile,
  assertCleanedUp,
  findQuote,
  quoteFields,
  readCustomer,
  removeCustomers,
  removeQuotes,
  requireDisposableStack,
  sendQuote,
  signUp,
} from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { staffApi, uniqueName, visitorApi } from '../support/staff.js'

const NOTE = `NOTE-PRIVEE-${Date.now().toString(36)}`
const emails = []
const quoteIds = []
let admin
let sales
let first
let second
let firstQuote
let secondQuote

test.beforeAll(async () => {
  requireDisposableStack()
  resetProtection()
  ;[admin, sales] = await Promise.all([staffApi('admin'), staffApi('sales')])
  first = await signUp('Alpha')
  second = await signUp('Beta')
  emails.push(first.email, second.email)
  const firstFields = quoteFields({ name: first.name, contact: first.email })
  const secondFields = quoteFields({ name: second.name, contact: second.email })
  firstQuote = await findQuote(sales, await sendQuote(first.api, firstFields, artworkFile(64)))
  secondQuote = await findQuote(sales, await sendQuote(second.api, secondFields, artworkFile(96)))
  for (const quote of [firstQuote, secondQuote]) {
    const noted = await sales.patch(`/api/quote-requests/${quote.id}`, {
      data: {
        internalNotes: `${NOTE} ${quote.reference}`,
        status: 'in-progress',
        revision: quote.revision,
      },
    })
    expect(noted.ok()).toBe(true)
  }
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  assertCleanedUp([
    ...(await removeQuotes(admin, quoteIds)),
    ...(await removeCustomers(admin, emails)),
  ])
})

test('each dashboard shows only its own request summaries', async () => {
  expect(firstQuote.customer).toBe(first.id)
  expect(secondQuote.customer).toBe(second.id)
  const artwork = await (
    await sales.get(`/api/enquiry-artwork?where[quote][equals]=${secondQuote.id}`)
  ).json()
  for (const [owner, own, other] of [
    [first, firstQuote, secondQuote],
    [second, secondQuote, firstQuote],
  ]) {
    const html = await (await owner.api.get('/fr/account')).text()
    expect(html).toContain(own.reference)
    expect(html).toContain(owner.email)
    expect(html).not.toContain(other.reference)
    expect(html).not.toContain(other.contact)
    expect(html).not.toContain(NOTE)
    expect(html).not.toContain(own.submissionKey)
    expect(html).not.toContain('internalNotes')
    expect(html).not.toContain(artwork.docs[0].filename)
  }
  const anonymous = await (await (await visitorApi()).get('/fr/account')).text()
  expect(anonymous).not.toContain(firstQuote.reference)
  expect(anonymous).not.toContain(NOTE)
})

test('a customer cannot read or find another customer', async () => {
  const api = first.api
  const own = await (await api.get('/api/customers?limit=100&depth=0')).json()
  expect(own.docs.map((doc) => doc.id)).toEqual([first.id])
  expect(own.totalDocs).toBe(1)
  expect(own.docs[0].googleId).toBeUndefined()
  expect((await (await api.get('/api/customers/count')).json()).totalDocs).toBe(1)
  for (const query of [
    `where[email][equals]=${encodeURIComponent(second.email)}`,
    `where[id][equals]=${second.id}`,
    `where[id][not_equals]=${first.id}`,
    'where[email][like]=example.com',
  ]) {
    const found = await (await api.get(`/api/customers?${query}&depth=0`)).json()
    expect(
      found.docs.map((doc) => doc.id).filter((id) => id !== first.id),
      query,
    ).toEqual([])
  }
  const direct = await api.get(`/api/customers/${second.id}?depth=0`)
  expect([403, 404]).toContain(direct.status())
  expect(await direct.text()).not.toContain(second.email)
})

test('a customer cannot change or delete another customer', async () => {
  const before = await readCustomer(admin, second.id)
  const change = { name: 'Compte détourné', email: 'pirate@example.com', phone: '0600000000' }
  const direct = await first.api.patch(`/api/customers/${second.id}`, { data: change })
  expect([403, 404]).toContain(direct.status())
  const bulk = await first.api.patch(`/api/customers?where[id][equals]=${second.id}`, {
    data: change,
  })
  expect(((await bulk.json()).docs ?? []).map((doc) => doc.id)).not.toContain(second.id)
  const removed = await first.api.delete(`/api/customers/${second.id}`)
  expect(removed.ok()).toBe(false)
  const after = await readCustomer(admin, second.id)
  expect(after).toMatchObject({ name: before.name, email: before.email, phone: before.phone })
  expect(after.updatedAt).toBe(before.updatedAt)
})

test('customers cannot read or change requests through the raw API, even their own', async () => {
  for (const quote of [firstQuote, secondQuote]) {
    const read = await first.api.get(`/api/quote-requests/${quote.id}?depth=0`)
    expect(read.status()).toBe(403)
    expect(await read.text()).not.toContain(NOTE)
    const change = await first.api.patch(`/api/quote-requests/${quote.id}`, {
      data: { status: 'won', internalNotes: 'modifié', customer: first.id },
    })
    expect(change.status()).toBe(403)
    const saved = await findQuote(sales, quote.reference)
    expect(saved).toMatchObject({
      status: 'in-progress',
      internalNotes: `${NOTE} ${quote.reference}`,
      customer: quote.customer,
    })
  }
  const listed = await first.api.get(`/api/quote-requests?where[customer][equals]=${first.id}`)
  expect(listed.status()).toBe(403)
  const key = crypto.randomUUID()
  const created = await first.api.post('/api/quote-requests', {
    data: { ...quoteFields({ submissionKey: key }), reference: 'PH-0000-FORGED00', customer: 1 },
  })
  expect(created.status()).toBe(403)
  const query = `where[submissionKey][equals]=${key}`
  expect((await (await sales.get(`/api/quote-requests?${query}`)).json()).totalDocs).toBe(0)
})

test('the request form takes ownership from the session, never from the request', async () => {
  const [editor, visitor] = await Promise.all([staffApi('editor'), visitorApi()])
  const hidden = await editor.post('/api/services?locale=fr', {
    data: {
      title: uniqueName('Service masqué'),
      summary: 'Essai',
      visibility: 'hidden',
      _status: 'published',
    },
  })
  expect(hidden.status()).toBe(201)
  const hiddenService = (await hidden.json()).doc.id
  const { user: staff } = await (await admin.get('/api/users/me')).json()
  const forged = {
    customer: String(second.id),
    status: 'won',
    internalNotes: 'injecté',
    assignedTo: String(staff.id),
    reference: 'PH-0000-FORGED00',
    service: String(hiddenService),
    category: '99999999',
    image: '1',
  }
  const cases = [
    [first.api, first.id],
    [visitor, null],
    [sales, null],
  ]
  try {
    for (const [api, owner] of cases) {
      const reference = await sendQuote(api, quoteFields(forged))
      const saved = await findQuote(admin, reference)
      quoteIds.push(saved.id)
      expect(reference).not.toBe(forged.reference)
      expect(saved).toMatchObject({
        customer: owner,
        status: 'new',
        service: null,
        category: null,
        image: null,
      })
      expect(saved.assignedTo ?? null).toBeNull()
      expect(saved.internalNotes ?? null).toBeNull()
      expect(saved.history.map((entry) => [entry.status, entry.changedBy ?? null])).toEqual([
        ['new', null],
      ])
    }
  } finally {
    expect((await admin.delete(`/api/services/${hiddenService}`)).ok()).toBe(true)
  }
})

test('sign-up ignores protected and foreign account fields', async () => {
  const started = Date.now()
  const forged = await signUp('Gamma', {
    googleId: 'google-forged',
    termsAcceptedAt: '2000-01-01T00:00:00.000Z',
    id: second.id,
    role: 'admin',
    collection: 'users',
  })
  emails.push(forged.email)
  expect(forged.id).not.toBe(second.id)
  const saved = await readCustomer(admin, forged.id)
  expect(saved.googleId ?? null).toBeNull()
  expect(Date.parse(saved.termsAcceptedAt)).toBeGreaterThanOrEqual(started - 60_000)
  expect(saved.role).toBeUndefined()
  expect((await forged.api.get('/api/users')).status()).toBe(403)
  expect((await readCustomer(admin, second.id)).email).toBe(second.email)
})

test('a customer can still update their own ordinary details', async () => {
  const changed = await first.api.patch(`/api/customers/${first.id}`, {
    data: { name: 'Alpha Modifié', phone: '+212 6 99 88 77 66' },
  })
  expect(changed.status()).toBe(200)
  expect(await readCustomer(admin, first.id)).toMatchObject({
    name: 'Alpha Modifié',
    phone: '+212 6 99 88 77 66',
    email: first.email,
  })
})
