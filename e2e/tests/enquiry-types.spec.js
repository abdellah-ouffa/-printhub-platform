import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { artworkFile, assertCleanedUp, removeCustomers, signUp } from '../support/accounts.js'
import { formHeaders, resetProtection, testDatabaseContainer } from '../support/forms.js'
import { logInToAdmin, staffApi, uniqueName, visitorApi } from '../support/staff.js'

test.beforeEach(() => resetProtection())

const shared = (overrides = {}) => ({
  submissionKey: crypto.randomUUID(),
  locale: 'fr',
  name: 'Client essai',
  contact: 'client@example.test',
  ...overrides,
})
const contactFields = (overrides = {}) =>
  shared({ kind: 'contact', message: 'Bonjour, une question.', ...overrides })
const quoteFields = (overrides = {}) =>
  shared({ kind: 'quote', dimensions: '500 x A5', deadline: 'one-month', ...overrides })

async function submit(api, multipart) {
  return api.post('/forms/quote', { headers: await formHeaders(api, 'quote'), multipart })
}

async function findByKey(admin, submissionKey) {
  const query = `where[submissionKey][equals]=${submissionKey}&depth=0`
  return (await (await admin.get(`/api/quote-requests?${query}`)).json()).docs
}

async function findByReference(admin, reference) {
  const query = `where[reference][equals]=${reference}&depth=0`
  return (await (await admin.get(`/api/quote-requests?${query}`)).json()).docs[0]
}

function insertLegacyRequest(name, status = 'new') {
  const reference = `PH-LEGACY-${Date.now().toString(36).toUpperCase()}`
  const sql = `INSERT INTO quote_requests (kind, reference, submission_key, name, contact, locale, message, deadline, status)
    VALUES ('unclassified', '${reference}', '${crypto.randomUUID()}', '${name}', 'legacy@example.test', 'fr', 'Ancienne demande', 'flexible', '${status}')
    RETURNING id`
  const output = execFileSync(
    'docker',
    [
      'exec',
      testDatabaseContainer(),
      'psql',
      '-qtA',
      '-U',
      'printhub_owner',
      '-d',
      'printhub',
      '-c',
      sql,
    ],
    { encoding: 'utf8' },
  )
  return { id: Number(output.trim().split('\n')[0]), reference }
}

async function current(url, data) {
  const admin = await staffApi('admin')
  const { revision } = await (await admin.get(`${url}?depth=0`)).json()
  return { data: { ...data, revision } }
}

const created = []
test.afterEach(async () => {
  const admin = await staffApi('admin')
  while (created.length > 0) {
    const id = created.pop()
    expect((await admin.delete(`/api/quote-requests/${id}`)).ok()).toBe(true)
  }
})

test('each form stores its own enquiry type with only its own details', async () => {
  const [admin, sales, editor, visitor] = await Promise.all([
    staffApi('admin'),
    staffApi('sales'),
    staffApi('editor'),
    visitorApi(),
  ])
  const owner = await signUp('enquiry-kind')
  try {
    const contact = contactFields({ message: 'سؤال\nبسطرين' })
    const contactResponse = await submit(owner.api, { ...contact, attachments: artworkFile() })
    expect(contactResponse.status()).toBe(201)
    const quote = quoteFields()
    const quoteResponse = await submit(visitor, quote)
    expect(quoteResponse.status()).toBe(201)

    const [savedContact] = await findByKey(admin, contact.submissionKey)
    const [savedQuote] = await findByKey(admin, quote.submissionKey)
    created.push(savedQuote.id)
    expect(savedContact).toMatchObject({
      kind: 'contact',
      message: 'سؤال\nبسطرين',
      customer: owner.id,
      status: 'new',
    })
    expect(savedContact.dimensions ?? null).toBeNull()
    expect(savedContact.deadline ?? null).toBeNull()
    expect(savedContact.category ?? null).toBeNull()
    expect(savedContact.classifiedBy ?? null).toBeNull()
    expect(savedQuote).toMatchObject({
      kind: 'quote',
      dimensions: '500 x A5',
      deadline: 'one-month',
      customer: null,
    })

    const query = `where[quote][equals]=${savedContact.id}`
    const [file] = (await (await sales.get(`/api/enquiry-artwork?${query}`)).json()).docs
    expect((await sales.get(file.url)).status()).toBe(200)
    expect((await editor.get(file.url)).status()).toBe(403)
    expect((await visitor.get(file.url)).status()).toBe(403)
    expect((await owner.api.get(file.url)).status()).toBe(403)
  } finally {
    assertCleanedUp(await removeCustomers(admin, [owner.email]))
  }
})

test('missing, unknown and mixed enquiry types are refused and nothing is saved', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const invalid = [
    [{ ...contactFields(), kind: undefined }, [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ kind: 'unclassified' }), [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ kind: 'newsletter' }), [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ dimensions: '10 x 10' }), [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ deadline: 'two-weeks' }), [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ category: '1' }), [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ image: '1' }), [{ field: 'form', code: 'invalid-form' }]],
    [contactFields({ message: '   ' }), [{ field: 'message', code: 'message-required' }]],
    [
      contactFields({ name: '', contact: 'nope', message: '' }),
      [
        { field: 'name', code: 'required' },
        { field: 'contact', code: 'invalid-contact' },
        { field: 'message', code: 'message-required' },
      ],
    ],
    [quoteFields({ deadline: 'yesterday' }), [{ field: 'form', code: 'invalid-form' }]],
  ]
  for (const [fields, errors] of invalid) {
    const multipart = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== undefined),
    )
    const response = await submit(visitor, multipart)
    expect(response.status()).toBe(422)
    expect((await response.json()).errors).toEqual(errors)
    expect(await findByKey(admin, fields.submissionKey)).toHaveLength(0)
  }
})

test('forged staff and classification fields never reach a new enquiry', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const { user: staff } = await (await admin.get('/api/users/me')).json()
  const forged = {
    classifiedBy: String(staff.id),
    classifiedAt: '2020-01-01T00:00:00.000Z',
    status: 'won',
    reference: 'PH-0000-FORGED00',
    internalNotes: 'injecté',
  }
  for (const fields of [contactFields(forged), quoteFields(forged)]) {
    const response = await submit(visitor, fields)
    expect(response.status()).toBe(201)
    const [saved] = await findByKey(admin, fields.submissionKey)
    created.push(saved.id)
    expect(saved).toMatchObject({ kind: fields.kind, status: 'new' })
    expect(saved.reference).not.toBe(forged.reference)
    expect(saved.classifiedBy ?? null).toBeNull()
    expect(saved.classifiedAt ?? null).toBeNull()
    expect(saved.internalNotes ?? null).toBeNull()
  }
})

test('a submitted type is fixed and quote stages stay with quotes', async () => {
  const [admin, sales, editor, visitor] = await Promise.all([
    staffApi('admin'),
    staffApi('sales'),
    staffApi('editor'),
    visitorApi(),
  ])
  const owner = await signUp('enquiry-fixed')
  try {
    const fields = contactFields()
    expect((await submit(owner.api, fields)).status()).toBe(201)
    const [saved] = await findByKey(admin, fields.submissionKey)
    const url = `/api/quote-requests/${saved.id}`

    for (const staff of [sales, admin]) {
      expect((await staff.patch(url, await current(url, { kind: 'quote' }))).status()).toBe(400)
      expect((await staff.patch(url, await current(url, { kind: 'unclassified' }))).status()).toBe(
        400,
      )
      expect((await staff.patch(url, await current(url, { status: 'quoted' }))).status()).toBe(400)
    }
    expect((await editor.patch(url, await current(url, { kind: 'quote' }))).status()).toBe(403)
    expect((await owner.api.patch(url, await current(url, { kind: 'quote' }))).status()).toBe(403)
    expect((await visitor.patch(url, await current(url, { kind: 'quote' }))).status()).toBe(403)
    const bulk = await sales.patch(
      `/api/quote-requests?where[id][equals]=${saved.id}`,
      await current(url, { kind: 'quote' }),
    )
    expect(bulk.status()).toBe(400)

    const after = await (await admin.get(`${url}?depth=0`)).json()
    expect(after).toMatchObject({ kind: 'contact', status: 'new' })
    expect(after.classifiedBy ?? null).toBeNull()
    expect(after.history.map((entry) => entry.status)).toEqual(['new'])

    const progress = await sales.patch(url, await current(url, { status: 'in-progress' }))
    expect(progress.status()).toBe(200)
    expect((await progress.json()).doc).toMatchObject({ kind: 'contact', status: 'in-progress' })
  } finally {
    assertCleanedUp(await removeCustomers(admin, [owner.email]))
  }
})

test('staff classify a legacy request once and the decision is recorded', async () => {
  const [admin, sales, editor] = await Promise.all([
    staffApi('admin'),
    staffApi('sales'),
    staffApi('editor'),
  ])
  const legacy = insertLegacyRequest(uniqueName('Demande ancienne'), 'won')
  created.push(legacy.id)
  const url = `/api/quote-requests/${legacy.id}`
  const { user: salesUser } = await (await sales.get('/api/users/me')).json()

  expect((await editor.patch(url, await current(url, { kind: 'quote' }))).status()).toBe(403)
  expect((await sales.patch(url, await current(url, { kind: 'contact' }))).status()).toBe(400)
  const before = await findByReference(admin, legacy.reference)
  expect(before).toMatchObject({ kind: 'unclassified', status: 'won', message: 'Ancienne demande' })

  const classified = await sales.patch(url, await current(url, { kind: 'quote' }))
  expect(classified.status()).toBe(200)
  const after = await findByReference(admin, legacy.reference)
  expect(after).toMatchObject({
    kind: 'quote',
    status: 'won',
    classifiedBy: salesUser.id,
    name: before.name,
    message: 'Ancienne demande',
    reference: legacy.reference,
  })
  expect(Date.parse(after.classifiedAt)).not.toBeNaN()

  expect((await admin.patch(url, await current(url, { kind: 'contact' }))).status()).toBe(400)
  const forged = await sales.patch(
    url,
    await current(url, { classifiedBy: null, classifiedAt: '2020-01-01T00:00:00.000Z' }),
  )
  expect(forged.status()).toBe(200)
  expect(await findByReference(admin, legacy.reference)).toMatchObject({
    kind: 'quote',
    classifiedBy: salesUser.id,
    classifiedAt: after.classifiedAt,
  })
})

test('staff see separate contact, quote and unclassified views', async ({ browser }) => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const contact = contactFields({ name: uniqueName('Vue contact') })
  const quote = quoteFields({ name: uniqueName('Vue devis') })
  expect((await submit(visitor, contact)).status()).toBe(201)
  expect((await submit(visitor, quote)).status()).toBe(201)
  const [savedContact] = await findByKey(admin, contact.submissionKey)
  const [savedQuote] = await findByKey(admin, quote.submissionKey)
  const legacy = insertLegacyRequest(uniqueName('Vue ancienne'))
  created.push(savedContact.id, savedQuote.id, legacy.id)

  const count = async (kind) =>
    (await (await admin.get(`/api/quote-requests?where[kind][equals]=${kind}&limit=1`)).json())
      .totalDocs

  for (const [language, labels] of [
    ['fr', ['Toutes les demandes', 'Message de contact', 'Demande de devis', 'À classer']],
    ['ar', ['كل الطلبات', 'رسالة تواصل', 'طلب عرض سعر', 'بانتظار التصنيف']],
  ]) {
    const context = await browser.newContext({ locale: language })
    const page = await context.newPage()
    try {
      await logInToAdmin(page, 'sales')
      await page.goto('/admin/collections/quote-requests')
      const views = page.locator('nav.printhub-enquiry-views')
      await expect(views.locator('a')).toHaveText(labels.map((label) => new RegExp(label)))
      await expect(page.locator('html')).toHaveAttribute(
        'dir',
        language === 'ar' ? /^rtl$/i : /^ltr$/i,
      )
      for (const [kind, label, shown, hidden] of [
        ['contact', labels[1], contact.name, quote.name],
        ['quote', labels[2], quote.name, contact.name],
        ['unclassified', labels[3], 'Vue ancienne', contact.name],
      ]) {
        const link = views.getByRole('link', { name: new RegExp(label) })
        await link.click()
        await page.waitForURL((url) => url.searchParams.get('where[kind][equals]') === kind)
        await expect(link).toHaveAttribute('aria-current', 'page')
        await expect(link.locator('.printhub-enquiry-view__count')).toHaveText(
          String(await count(kind)),
        )
        await expect(page.locator('table').getByText(shown).first()).toBeVisible()
        await expect(page.locator('table').getByText(hidden)).toHaveCount(0)
      }
      const details = page.locator('article.printhub-enquiry .printhub-enquiry__details')
      await page.goto(`/admin/collections/quote-requests/${savedContact.id}`)
      await expect(page.locator('article.printhub-enquiry')).toBeVisible()
      await expect(details).toHaveCount(0)
      await page.goto(`/admin/collections/quote-requests/${savedQuote.id}`)
      await expect(details).toContainText('500 x A5')
    } finally {
      await context.close()
    }
  }
})
