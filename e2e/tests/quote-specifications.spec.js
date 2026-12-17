import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { openWorkspace } from '../support/enquiryWorkspace.js'
import { resetProtection } from '../support/forms.js'
import {
  casablancaDate,
  catalogue,
  columns,
  fields,
  savedByKey,
  submit,
} from '../support/quoteSpecifications.js'
import { sql } from '../support/rowLocks.js'
import { staffApi, uniqueName, visitorApi } from '../support/staff.js'

test.beforeEach(() => resetProtection())

test('a quote stores the exact preferred day and quantity, and staff read them clearly', async ({
  browser,
}) => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const { category, service } = await catalogue(admin)
  const preferredDate = casablancaDate(45)
  const multipart = fields({
    service: String(service),
    category: String(category.id),
    quantity: '1500',
    dimensions: 'Format A5, kraft',
    deadline: 'specific',
    preferredDate,
  })
  const response = await submit(visitor, multipart)
  expect(response.status()).toBe(201)
  const [saved] = await savedByKey(admin, multipart.submissionKey)
  try {
    expect(saved).toMatchObject({
      quantity: 1500,
      preferredDate,
      deadline: 'specific',
      dimensions: 'Format A5, kraft',
      service,
      category: category.id,
    })
    expect(columns(saved.id)).toBe(`1500|${preferredDate}|specific|${service}|${category.id}`)

    const { context, page, workspace } = await openWorkspace(browser, saved)
    const date = workspace.locator(`time[datetime="${preferredDate}"]`)
    const [year, month, day] = preferredDate.split('-').map(Number)
    const expected = new Intl.DateTimeFormat('fr-MA', {
      dateStyle: 'full',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)))
    await expect(date).toHaveText(expected)
    const entry = workspace.locator('.printhub-enquiry__entry', {
      has: page.locator(`time[datetime="${preferredDate}"]`),
    })
    await expect(entry.locator('dt')).toHaveText('Date souhaitée — à confirmer')
    const dimensions = workspace.locator('.printhub-enquiry__entry', {
      has: page.locator('dt', { hasText: /^Format ou dimensions$/ }),
    })
    await expect(dimensions.locator('dd')).toHaveText('Format A5, kraft')
    const quantity = workspace.locator('.printhub-enquiry__entry', {
      has: page.locator('dt', { hasText: /^Quantité$/ }),
    })
    await expect(quantity.locator('dd')).toHaveText('1500')
    await context.close()
  } finally {
    assertCleanedUp(await removeQuotes(admin, [saved.id]))
  }
})

test('invalid specifications are explained and nothing is saved', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const specific = { deadline: 'specific' }
  const contact = { kind: 'contact', message: 'Bonjour, une question.' }
  const cases = [
    [{ ...specific }, [{ field: 'preferredDate', code: 'date-required' }]],
    [
      { ...specific, preferredDate: casablancaDate(-1) },
      [{ field: 'preferredDate', code: 'past-date' }],
    ],
    [
      { ...specific, preferredDate: '2031-02-30' },
      [{ field: 'preferredDate', code: 'invalid-date' }],
    ],
    [
      { ...specific, preferredDate: '30/01/2031' },
      [{ field: 'preferredDate', code: 'invalid-date' }],
    ],
    [
      { deadline: 'one-month', preferredDate: casablancaDate(10) },
      [{ field: 'form', code: 'invalid-form' }],
    ],
    [{ quantity: '0' }, [{ field: 'quantity', code: 'invalid-quantity' }]],
    [{ quantity: '2.5' }, [{ field: 'quantity', code: 'invalid-quantity' }]],
    [{ quantity: '9007199254740992' }, [{ field: 'quantity', code: 'invalid-quantity' }]],
    [{ ...contact, quantity: '20' }, [{ field: 'form', code: 'invalid-form' }]],
    [{ ...contact, preferredDate: casablancaDate(10) }, [{ field: 'form', code: 'invalid-form' }]],
  ]
  for (const [overrides, errors] of cases) {
    const multipart = fields(overrides)
    const response = await submit(visitor, multipart)
    expect(response.status(), JSON.stringify(overrides)).toBe(422)
    expect(await response.json()).toEqual({ errors })
    expect(await savedByKey(admin, multipart.submissionKey)).toEqual([])
  }
})

test('today in Morocco is accepted and empty optional values stay empty', async () => {
  const [admin, visitor] = await Promise.all([staffApi('admin'), visitorApi()])
  const today = fields({ deadline: 'specific', preferredDate: casablancaDate(0), quantity: '' })
  const empty = fields({ deadline: 'two-weeks', preferredDate: '', quantity: '   ' })
  const ids = []
  try {
    for (const multipart of [today, empty]) {
      expect((await submit(visitor, multipart)).status()).toBe(201)
      ids.push((await savedByKey(admin, multipart.submissionKey))[0].id)
    }
    expect(columns(ids[0])).toBe(`NULL|${casablancaDate(0)}|specific|NULL|NULL`)
    expect(columns(ids[1])).toBe('NULL|NULL|two-weeks|NULL|NULL')
  } finally {
    assertCleanedUp(await removeQuotes(admin, ids))
  }
})

test('a product from another service is refused, and a product alone sets its service', async () => {
  const [admin, editor, visitor] = await Promise.all([
    staffApi('admin'),
    staffApi('editor'),
    visitorApi(),
  ])
  const { category, service, other } = await catalogue(admin)
  const mismatch = fields({ service: String(other), category: String(category.id) })
  const refused = await submit(visitor, mismatch)
  expect(refused.status()).toBe(422)
  expect(await refused.json()).toEqual({
    errors: [{ field: 'category', code: 'product-mismatch' }],
  })
  expect(await savedByKey(admin, mismatch.submissionKey)).toEqual([])

  const created = await editor.post('/api/categories?locale=fr', {
    data: {
      title: uniqueName('Produit sans service'),
      summary: 'Essai',
      visibility: 'visible',
      _status: 'published',
    },
  })
  expect(created.status()).toBe(201)
  const free = (await created.json()).doc.id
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
  const ids = []
  try {
    const cases = [
      [{ category: String(category.id) }, `|${service}|${category.id}`],
      [{ service: '', category: String(category.id) }, `|${service}|${category.id}`],
      [{ service: String(other), category: String(free) }, `|${other}|${free}`],
      [
        { service: String(hiddenService), category: String(category.id) },
        `|${service}|${category.id}`,
      ],
      [{ service: String(other), category: '99999999' }, `|${other}|NULL`],
    ]
    for (const [overrides, stored] of cases) {
      const multipart = fields(overrides)
      expect((await submit(visitor, multipart)).status(), JSON.stringify(overrides)).toBe(201)
      const [saved] = await savedByKey(admin, multipart.submissionKey)
      ids.push(saved.id)
      expect(columns(saved.id)).toBe(`NULL|NULL|flexible${stored}`)
    }
  } finally {
    assertCleanedUp(await removeQuotes(admin, ids))
    expect((await admin.delete(`/api/categories/${free}`)).ok()).toBe(true)
    expect((await admin.delete(`/api/services/${hiddenService}`)).ok()).toBe(true)
  }
})

test('the database refuses impossible specifications written around the application', () => {
  const insert = (values) => {
    const reference = `PH-SPEC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
    return sql(`INSERT INTO quote_requests (reference, submission_key, name, contact, locale, status, revision, ${Object.keys(values).join(', ')})
      VALUES ('${reference}', '${crypto.randomUUID()}', 'Base', 'db@example.test', 'fr', 'new', 0, ${Object.values(values).join(', ')})
      RETURNING id`)
  }
  const refused = [
    { kind: "'quote'", quantity: '0' },
    { kind: "'quote'", quantity: '1.5' },
    { kind: "'quote'", deadline: "'specific'", preferred_date: "'2031-02-30'" },
    { kind: "'quote'", deadline: "'specific'", preferred_date: "'2031-2-03'" },
    { kind: "'quote'", deadline: "'flexible'", preferred_date: "'2031-02-03'" },
    { kind: "'contact'", quantity: '3' },
    { kind: "'unclassified'", deadline: "'specific'", preferred_date: "'2031-02-03'" },
    { kind: "'quote'", preferred_date: "'2031-02-03'" },
    { kind: "'quote'", deadline: 'NULL', preferred_date: "'2031-02-03'" },
  ]
  for (const values of refused) {
    expect(() => insert(values), JSON.stringify(values)).toThrow(/quote_requests_|out of range/)
  }
  const accepted = insert({
    kind: "'quote'",
    quantity: '7',
    deadline: "'specific'",
    preferred_date: "'2001-01-01'",
  })
  expect(Number(accepted)).toBeGreaterThan(0)
  sql(`DELETE FROM quote_requests WHERE id = ${Number(accepted)}`)
})

test('staff keep working on a request whose preferred day has passed', async () => {
  const sales = await staffApi('sales')
  const reference = `PH-PAST-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  const id = Number(
    sql(`INSERT INTO quote_requests (kind, reference, submission_key, name, contact, locale, status, revision, quantity, deadline, preferred_date)
      VALUES ('quote', '${reference}', '${crypto.randomUUID()}', 'Client passé', 'past@example.test', 'fr', 'new', 0, 40, 'specific', '2020-02-29')
      RETURNING id`),
  )
  try {
    const response = await sales.patch(`/api/quote-requests/${id}?depth=0`, {
      data: {
        status: 'in-progress',
        internalNotes: 'Rappeler le client',
        revision: 0,
        preferredDate: '2099-01-01',
        quantity: 1,
      },
    })
    expect(response.status()).toBe(200)
    expect(columns(id)).toBe('40|2020-02-29|specific|NULL|NULL')
    expect(
      sql(
        `SELECT status || '|' || internal_notes || '|' || revision FROM quote_requests WHERE id = ${id}`,
      ),
    ).toBe('in-progress|Rappeler le client|1')
  } finally {
    sql(`DELETE FROM quote_requests WHERE id = ${id}`)
  }
})

test('legacy precise deadlines stay without an invented date', async ({ browser }) => {
  const reference = `PH-OLD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  const id = Number(
    sql(`INSERT INTO quote_requests (kind, reference, submission_key, name, contact, locale, message, status, revision, deadline, dimensions)
      VALUES ('quote', '${reference}', '${crypto.randomUUID()}', 'Client ancien', 'old@example.test', 'fr', 'Pour le 3 mars, 200 pièces', 'new', 0, 'specific', '200 pièces')
      RETURNING id`),
  )
  try {
    expect(columns(id)).toBe('NULL|NULL|specific|NULL|NULL')
    const { context, page, workspace } = await openWorkspace(browser, { id })
    const summary = workspace.locator('section[aria-labelledby="enquiry-summary"]')
    await expect(summary.locator('time')).toHaveCount(0)
    await expect(summary.locator('dt', { hasText: /^Date souhaitée/ })).toHaveCount(0)
    await expect(summary.locator('dt', { hasText: /^Quantité$/ })).toHaveCount(0)
    const deadline = summary.locator('.printhub-enquiry__entry', {
      has: page.locator('dt', { hasText: /^Échéance$/ }),
    })
    await expect(deadline.locator('dd')).toHaveText(
      'Date précise, non saisie dans un champ (voir le message)',
    )
    await context.close()
  } finally {
    sql(`DELETE FROM quote_requests WHERE id = ${id}`)
  }
})
