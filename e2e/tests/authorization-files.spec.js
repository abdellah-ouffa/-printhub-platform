import { expect, test } from '@playwright/test'
import {
  artworkFile,
  assertCleanedUp,
  findQuote,
  quoteFields,
  removeCustomers,
  requireDisposableStack,
  sendQuote,
  signUp,
} from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { staffApi, visitorApi } from '../support/staff.js'

const NOTE = `NOTE-FICHIER-${Date.now().toString(36)}`
const PDF = artworkFile(128)
const emails = []
const identities = {}
let quote
let artwork

const ALLOWED = new Set(['sales', 'admin'])

test.beforeAll(async () => {
  requireDisposableStack()
  resetProtection()
  const [admin, editor, sales, anonymous] = await Promise.all([
    staffApi('admin'),
    staffApi('editor'),
    staffApi('sales'),
    visitorApi(),
  ])
  const owner = await signUp('Proprietaire')
  const other = await signUp('Autre')
  emails.push(owner.email, other.email)
  Object.assign(identities, {
    anonymous,
    owner: owner.api,
    other: other.api,
    editor,
    sales,
    admin,
  })
  const fields = quoteFields({ name: owner.name, contact: owner.email })
  quote = await findQuote(sales, await sendQuote(owner.api, fields, PDF))
  await sales.patch(`/api/quote-requests/${quote.id}`, {
    data: { internalNotes: NOTE, revision: quote.revision },
  })
  const listed = await sales.get(`/api/enquiry-artwork?where[quote][equals]=${quote.id}`)
  ;[artwork] = (await listed.json()).docs
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  assertCleanedUp(await removeCustomers(identities.admin, emails))
})

test('only sales and administrators read requests and artwork records', async () => {
  for (const [name, api] of Object.entries(identities)) {
    const allowed = ALLOWED.has(name)
    const record = await api.get(`/api/quote-requests/${quote.id}?depth=0`)
    const list = await api.get(`/api/quote-requests?where[id][equals]=${quote.id}`)
    const file = await api.get(`/api/enquiry-artwork/${artwork.id}?depth=0`)
    const files = await api.get(`/api/enquiry-artwork?where[quote][equals]=${quote.id}`)
    for (const response of [record, list, file, files]) {
      expect(response.status(), `${name} ${response.url()}`).toBe(allowed ? 200 : 403)
    }
    const bodies = (await Promise.all([record, list, file, files].map((r) => r.text()))).join()
    if (allowed) {
      expect((await record.json()).internalNotes, name).toBe(NOTE)
      expect((await file.json()).filename, name).toBe(artwork.filename)
    } else {
      expect(bodies, name).not.toContain(NOTE)
      expect(bodies, name).not.toContain(artwork.filename)
      expect(bodies, name).not.toContain(quote.reference)
    }
  }
})

test('the private file URL serves the exact bytes to sales and administrators only', async () => {
  for (const [name, api] of Object.entries(identities)) {
    const response = await api.get(artwork.url)
    const body = await response.body()
    const headers = response.headers()
    if (ALLOWED.has(name)) {
      expect(response.status(), name).toBe(200)
      expect(body.equals(PDF.buffer), name).toBe(true)
      expect(headers['content-type'], name).toContain('application/pdf')
      expect(headers['content-disposition'], name).toMatch(/^attachment/)
      expect(headers['cache-control'], name).toBe('private, no-store')
    } else {
      expect(response.status(), name).toBe(403)
      expect(body.includes('%PDF'), name).toBe(false)
      expect(headers['content-type'] ?? '', name).not.toContain('application/pdf')
    }
  }
})

test('a known artwork name cannot be fetched through other paths', async () => {
  const name = artwork.filename
  const paths = [
    `/api/media/file/${name}`,
    `/api/media/file/..%2Fartwork%2F${name}`,
    `/api/media/file/%2E%2E%2Fartwork%2F${name}`,
    `/api/enquiry-artwork/file/${name}?download=true`,
    `/api/enquiry-artwork/file/${name.toUpperCase()}`,
    `/storage/artwork/${name}`,
    `/artwork/${name}`,
    `/${name}`,
  ]
  for (const who of ['anonymous', 'other', 'editor']) {
    for (const path of paths) {
      const response = await identities[who].get(path)
      expect((await response.body()).includes('%PDF'), `${who} ${path}`).toBe(false)
      expect(response.status(), `${who} ${path}`).toBeGreaterThanOrEqual(400)
    }
    const head = await identities[who].head(artwork.url)
    expect(head.status(), `${who} HEAD`).not.toBe(200)
  }
})

test('public marketing images stay public while their records and notes stay private', async () => {
  const { editor, anonymous, owner } = identities
  const found = await editor.get('/api/categories?where[slug][equals]=paper-bags&locale=fr&depth=1')
  const category = (await found.json()).docs[0]
  const image = category.gallery[0].image
  const marker = `NOTE-MEDIA-${Date.now().toString(36)}`
  const original = image.reviewNotes ?? null
  const noted = await editor.patch(`/api/media/${image.id}?locale=fr`, {
    data: { reviewNotes: marker },
  })
  expect(noted.ok()).toBe(true)
  try {
    const file = await anonymous.get(image.url)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-type']).toMatch(/^image\//)
    expect(file.headers()['cache-control'] ?? '').not.toContain('no-store')
    expect((await file.body()).subarray(8, 12).toString('latin1')).toBe('WEBP')
    for (const api of [anonymous, owner]) {
      const record = await api.get(`/api/media/${image.id}?depth=0`)
      expect(record.status()).toBe(403)
      expect(await record.text()).not.toContain(marker)
    }
    const page = await (await anonymous.get(`/fr/catalogue/${category.slug}`)).text()
    expect(page).toContain(image.filename.replace(/\.\w+$/, ''))
    expect(page).not.toContain(marker)
  } finally {
    const restored = await editor.patch(`/api/media/${image.id}?locale=fr`, {
      data: { reviewNotes: original },
    })
    expect(restored.ok()).toBe(true)
  }
})

test('deleting a request removes its private file', async () => {
  const { admin, sales } = identities
  expect((await admin.delete(`/api/quote-requests/${quote.id}`)).ok()).toBe(true)
  const gone = await sales.get(artwork.url)
  expect(gone.ok()).toBe(false)
  expect((await gone.body()).includes('%PDF')).toBe(false)
  const records = await sales.get(`/api/enquiry-artwork?where[quote][equals]=${quote.id}`)
  expect((await records.json()).totalDocs).toBe(0)
})
