import { execFileSync, spawn } from 'node:child_process'
import { expect, test } from '@playwright/test'
import { resetProtection, testDatabaseContainer } from '../support/forms.js'
import { BASE_URL, staffApi, uniqueName } from '../support/staff.js'

const SECOND_INSTANCE = process.env.SECOND_INSTANCE_URL
const database = (interactive = false) => [
  'exec',
  ...(interactive ? ['-i'] : []),
  testDatabaseContainer(),
  'psql',
  '-qtA',
  '-v',
  'ON_ERROR_STOP=1',
  '-U',
  'printhub_owner',
  '-d',
  'printhub',
]

function sql(statement) {
  return execFileSync('docker', [...database(), '-c', statement], { encoding: 'utf8' }).trim()
}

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

const waitingOn = () =>
  Number(
    sql(`SELECT count(*) FROM pg_stat_activity
      WHERE wait_event_type = 'Lock' AND query ILIKE '%quote_requests%'
        AND cardinality(pg_blocking_pids(pid)) > 0`),
  )

async function holdRow(id) {
  const session = spawn('docker', database(true), { stdio: ['pipe', 'pipe', 'inherit'] })
  let output = ''
  session.stdout.on('data', (chunk) => {
    output += chunk
  })
  const closed = new Promise((resolve) => session.on('close', resolve))
  session.stdin.write(
    `BEGIN;\nSELECT pg_backend_pid() FROM quote_requests WHERE id = ${id} FOR UPDATE;\n`,
  )
  await expect.poll(() => output.trim()).toMatch(/^\d+$/)
  return {
    release: async () => {
      session.stdin.end('COMMIT;\n')
      expect(await closed).toBe(0)
    },
    abandon: () => session.kill(),
  }
}

async function race(id, first, second) {
  const lock = await holdRow(id)
  try {
    expect(waitingOn()).toBe(0)
    const firstResponse = first()
    await expect.poll(waitingOn).toBe(1)
    const secondResponse = second()
    await expect.poll(waitingOn).toBe(2)
    await lock.release()
    return await Promise.all([firstResponse, secondResponse])
  } catch (error) {
    lock.abandon()
    throw error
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
      () => sales.patch(url, { data: { kind: 'contact' } }),
      () => admin.patch(url, { data: { kind: 'quote' } }),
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
      () => sales.patch(`/api/quote-requests/${legacy.id}`, { data: { kind: 'contact' } }),
      () =>
        admin.patch(`/api/quote-requests?where[id][equals]=${legacy.id}`, {
          data: { kind: 'quote' },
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
      const classify = () => sales.patch(url, { data: { kind: 'contact' } })
      const quoted = () => admin.patch(url, { data: { status: 'quoted' } })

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
