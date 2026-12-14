import { expect, test } from '@playwright/test'
import { createPdf } from '../support/pdf.js'
import { formHeaders, resetProtection } from '../support/forms.js'
import { staffApi, visitorApi } from '../support/staff.js'

test.beforeEach(() => resetProtection())

const PDF = {
  name: '../../plan client.pdf',
  mimeType: 'application/pdf',
  buffer: createPdf(),
}

const quoteFields = (overrides = {}) => ({
  kind: 'quote',
  submissionKey: crypto.randomUUID(),
  locale: 'fr',
  name: 'Client essai',
  contact: 'client@example.test',
  ...overrides,
})

async function findQuote(api, reference) {
  const query = `where[reference][equals]=${reference}&depth=1&locale=fr`
  const { docs } = await (await api.get(`/api/quote-requests?${query}`)).json()
  return docs[0]
}

async function findArtwork(api, quote) {
  const query = `where[quote][equals]=${quote.id}`
  return (await (await api.get(`/api/enquiry-artwork?${query}`)).json()).docs
}

test('a quote keeps its gallery selection and protects the customer file', async () => {
  const [sales, editor, admin, visitor] = await Promise.all([
    staffApi('sales'),
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const found = await editor.get('/api/categories?where[slug][equals]=paper-bags&locale=fr&depth=0')
  const category = (await found.json()).docs[0]
  const image = category.gallery[2].image
  const response = await visitor.post('/forms/quote', {
    headers: await formHeaders(visitor, 'quote'),
    multipart: { ...quoteFields({ category: category.id, image }), attachments: PDF },
  })
  expect(response.status()).toBe(201)
  const { reference } = await response.json()

  const quote = await findQuote(sales, reference)
  expect(quote.category.id).toBe(category.id)
  expect(quote.image.id).toBe(image)
  const [file] = await findArtwork(sales, quote)
  expect(file.filename).toMatch(/^[0-9a-f-]{36}\.pdf$/)

  expect((await visitor.get(file.url)).status()).toBe(403)
  expect((await editor.get(file.url)).status()).toBe(403)
  const download = await sales.get(file.url)
  expect(download.status()).toBe(200)
  expect(download.headers()['cache-control']).toContain('no-store')
  expect(download.headers()['content-disposition']).toContain('attachment')

  const change = { status: 'in-progress', name: 'Nom modifié', revision: quote.revision }
  await sales.patch(`/api/quote-requests/${quote.id}?locale=fr`, { data: change })
  const updated = await findQuote(sales, reference)
  expect(updated.name).toBe('Client essai')
  expect(updated.history.map((entry) => entry.status)).toEqual(['new', 'in-progress'])

  expect((await admin.delete(`/api/quote-requests/${quote.id}`)).ok()).toBe(true)
  expect((await admin.get(file.url)).ok()).toBe(false)
})

test('an image from another category is not attached to the quote', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const categories = await (await admin.get('/api/categories?locale=fr&depth=0&limit=2')).json()
  const [first, second] = categories.docs
  const image = second.gallery[0].image
  const response = await visitor.post('/forms/quote', {
    headers: await formHeaders(visitor, 'quote'),
    multipart: quoteFields({ category: first.id, image }),
  })
  const quote = await findQuote(admin, (await response.json()).reference)
  expect(quote.category.id).toBe(first.id)
  expect(quote.image ?? null).toBeNull()
  await admin.delete(`/api/quote-requests/${quote.id}`)
})

test('simultaneous repeats save one request', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const multipart = quoteFields()
  const headers = await formHeaders(visitor, 'quote')
  const responses = await Promise.all(
    [1, 2, 3].map(() => visitor.post('/forms/quote', { headers, multipart })),
  )
  const bodies = await Promise.all(responses.map((response) => response.json()))
  expect(new Set(bodies.map((body) => body.reference)).size).toBe(1)
  expect(bodies[0].reference).toMatch(/^PH-/)
  const query = `where[submissionKey][equals]=${multipart.submissionKey}`
  const saved = await (await admin.get(`/api/quote-requests?${query}`)).json()
  expect(saved.totalDocs).toBe(1)
  await admin.delete(`/api/quote-requests/${saved.docs[0].id}`)
})

test('a damaged PDF is explained and nothing is saved', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const fields = quoteFields()
  const response = await visitor.post('/forms/quote', {
    headers: await formHeaders(visitor, 'quote'),
    multipart: { ...fields, attachments: { ...PDF, buffer: Buffer.from('%PDF-1.4 damaged') } },
  })
  expect(response.status()).toBe(422)
  expect((await response.json()).errors).toEqual([
    { field: 'attachments', code: 'attachment-type' },
  ])
  const query = `where[submissionKey][equals]=${fields.submissionKey}`
  expect((await (await admin.get(`/api/quote-requests?${query}`)).json()).totalDocs).toBe(0)
})

test('disguised files, missing details and foreign sites are refused', async () => {
  const visitor = await visitorApi()
  const disguised = {
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from('MZ program'),
  }
  const rejected = await visitor.post('/forms/quote', {
    headers: await formHeaders(visitor, 'quote'),
    multipart: { ...quoteFields(), attachments: disguised },
  })
  expect(rejected.status()).toBe(422)
  expect(await rejected.json()).toEqual({
    errors: [{ field: 'attachments', code: 'attachment-type' }],
  })
  const incomplete = await visitor.post('/forms/quote', {
    headers: await formHeaders(visitor, 'quote'),
    multipart: quoteFields({ name: '' }),
  })
  expect(incomplete.status()).toBe(422)
  const foreign = await visitor.post('/forms/quote', {
    multipart: quoteFields(),
    headers: { Origin: 'https://example.com' },
  })
  expect(foreign.status()).toBe(403)
})
