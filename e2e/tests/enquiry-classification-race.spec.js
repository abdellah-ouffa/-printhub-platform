import { expect, test } from '@playwright/test'
import { resetProtection } from '../support/forms.js'
import { race, sql } from '../support/rowLocks.js'
import { BASE_URL, staffApi, uniqueName } from '../support/staff.js'

const SECOND_INSTANCE = process.env.SECOND_INSTANCE_URL
function insertLegacyRequest(status = 'new') {
  const reference = `PH-RACE-${Date.now().toString(36).toUpperCase()}`
  const id =
    sql(`INSERT INTO quote_requests (kind, reference, submission_key, name, contact, locale, message, deadline, status)
    VALUES ('unclassified', '${reference}', '${crypto.randomUUID()}', '${uniqueName('Demande concurrente')}', 'race@example.test', 'fr', 'Ancienne demande', 'flexible', '${status}')
    RETURNING id`)
  return { id: Number(id.split('\n')[0]), reference }
}

function stored(id) {
  const row =
    sql(`SELECT kind, status, coalesce(classified_by_id::text, ''), classified_at IS NOT NULL, message
    FROM quote_requests WHERE id = ${id}`)
  const [kind, status, classifiedBy, classifiedAt, message] = row.split('|')
  return {
    kind,
    status,
    classifiedBy: classifiedBy === '' ? null : Number(classifiedBy),
    classified: classifiedAt === 't',
    message,
  }
}

async function userId(api) {
  return (await (await api.get('/api/users/me')).json()).user.id
}

const created = []
test.beforeEach(() => resetProtection())
test.afterEach(() => {
  if (created.length > 0)
    sql(`DELETE FROM quote_requests WHERE id IN (${created.splice(0).join(',')})`)
})

test.describe('classification across two application instances', () => {
  test.skip(!SECOND_INSTANCE, 'Set SECOND_INSTANCE_URL to a second application instance.')

  test('two staff members classifying one request at once cannot both succeed', async () => {
    const sales = await staffApi('sales', BASE_URL)
    const admin = await staffApi('admin', SECOND_INSTANCE)
    const ids = { contact: await userId(sales), quote: await userId(admin) }
    const legacy = insertLegacyRequest()
    created.push(legacy.id)
    const url = `/api/quote-requests/${legacy.id}`

    const responses = await race(
      legacy.id,
      () => sales.patch(url, { data: { kind: 'contact', revision: 0 } }),
      () => admin.patch(url, { data: { kind: 'quote', revision: 0 } }),
    )
    const outcome = Object.fromEntries(
      ['contact', 'quote'].map((kind, index) => [kind, responses[index].status()]),
    )
    expect(Object.values(outcome).sort()).toEqual([200, 400])
    const winner = outcome.contact === 200 ? 'contact' : 'quote'
    expect(stored(legacy.id)).toEqual({
      kind: winner,
      status: 'new',
      classifiedBy: ids[winner],
      classified: true,
      message: 'Ancienne demande',
    })
  })

  test('a bulk classification and a single one cannot both succeed', async () => {
    const sales = await staffApi('sales', SECOND_INSTANCE)
    const admin = await staffApi('admin', BASE_URL)
    const ids = { contact: await userId(sales), quote: await userId(admin) }
    const legacy = insertLegacyRequest()
    created.push(legacy.id)

    const [single, bulk] = await race(
      legacy.id,
      () =>
        sales.patch(`/api/quote-requests/${legacy.id}`, { data: { kind: 'contact', revision: 0 } }),
      () =>
        admin.patch(`/api/quote-requests?where[id][equals]=${legacy.id}`, {
          data: { kind: 'quote', revision: 0 },
        }),
    )
    const bulkApplied = bulk.ok() && (await bulk.json()).docs.length === 1
    expect([single.ok(), bulkApplied].filter(Boolean)).toHaveLength(1)
    const winner = single.ok() ? 'contact' : 'quote'
    expect(stored(legacy.id)).toMatchObject({
      kind: winner,
      classifiedBy: ids[winner],
      classified: true,
    })
  })

  for (const order of ['classification first', 'status change first']) {
    test(`a contact classification and a quote status cannot both persist (${order})`, async () => {
      const sales = await staffApi('sales', BASE_URL)
      const admin = await staffApi('admin', SECOND_INSTANCE)
      const salesId = await userId(sales)
      const legacy = insertLegacyRequest()
      created.push(legacy.id)
      const url = `/api/quote-requests/${legacy.id}`
      const classify = () => sales.patch(url, { data: { kind: 'contact', revision: 0 } })
      const quoted = () => admin.patch(url, { data: { status: 'quoted', revision: 0 } })

      const [classified, status] =
        order === 'classification first'
          ? await race(legacy.id, classify, quoted)
          : (await race(legacy.id, quoted, classify)).reverse()
      expect([classified.status(), status.status()].sort()).toEqual([200, 400])
      expect(stored(legacy.id)).toEqual(
        classified.ok()
          ? {
              kind: 'contact',
              status: 'new',
              classifiedBy: salesId,
              classified: true,
              message: 'Ancienne demande',
            }
          : {
              kind: 'unclassified',
              status: 'quoted',
              classifiedBy: null,
              classified: false,
              message: 'Ancienne demande',
            },
      )
    })
  }
})
