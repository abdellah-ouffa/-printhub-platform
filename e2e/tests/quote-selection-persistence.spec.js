import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { columns, fields, savedByKey, submit } from '../support/quoteSpecifications.js'
import { holdTransaction, sql } from '../support/rowLocks.js'
import { staffApi, uniqueName, visitorApi } from '../support/staff.js'

test.beforeEach(() => resetProtection())

const categoryWaiters = () =>
  Number(
    sql(`SELECT count(*) FROM pg_stat_activity
      WHERE wait_event_type = 'Lock' AND query ILIKE '%FROM categories%FOR SHARE%'
        AND cardinality(pg_blocking_pids(pid)) > 0`),
  )

test('the saved service and product are checked again while the request is written', async () => {
  const [admin, editor, visitor] = await Promise.all([
    staffApi('admin'),
    staffApi('editor'),
    visitorApi(),
  ])
  const published = { summary: 'Essai', visibility: 'visible', _status: 'published' }
  const create = async (collection, data) => {
    const response = await editor.post(`/api/${collection}?locale=fr`, { data })
    expect(response.status()).toBe(201)
    return (await response.json()).doc.id
  }
  const first = await create('services', { title: uniqueName('Service A'), ...published })
  const second = await create('services', { title: uniqueName('Service B'), ...published })
  const product = await create('categories', {
    title: uniqueName('Produit concurrent'),
    service: first,
    ...published,
  })
  const ids = []
  const moveProductTo = (service) =>
    holdTransaction(`UPDATE categories SET service_id = ${service} WHERE id = ${product}`)
  try {
    const mismatch = fields({ service: String(first), category: String(product) })
    const held = await moveProductTo(second)
    let pending
    try {
      expect(categoryWaiters()).toBe(0)
      pending = submit(visitor, mismatch)
      await expect.poll(categoryWaiters).toBe(1)
      await held.release()
    } catch (error) {
      held.abandon()
      throw error
    }
    const refused = await pending
    expect(refused.status()).toBe(422)
    expect(await refused.json()).toEqual({
      errors: [{ field: 'category', code: 'product-mismatch' }],
    })
    expect(await savedByKey(admin, mismatch.submissionKey)).toEqual([])

    const derived = fields({ category: String(product) })
    const again = await moveProductTo(first)
    try {
      pending = submit(visitor, derived)
      await expect.poll(categoryWaiters).toBe(1)
      await again.release()
    } catch (error) {
      again.abandon()
      throw error
    }
    expect((await pending).status()).toBe(201)
    const [saved] = await savedByKey(admin, derived.submissionKey)
    ids.push(saved.id)
    expect(columns(saved.id)).toBe(`NULL|NULL|flexible|${first}|${product}`)
  } finally {
    assertCleanedUp(await removeQuotes(admin, ids))
    expect((await admin.delete(`/api/categories/${product}`)).ok()).toBe(true)
    for (const service of [first, second]) {
      expect((await admin.delete(`/api/services/${service}`)).ok()).toBe(true)
    }
  }
})
