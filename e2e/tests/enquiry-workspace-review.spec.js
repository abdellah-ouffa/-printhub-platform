import { expect, test } from '@playwright/test'
import {
  apiUrl,
  cleanWorkspace,
  current,
  expectNoHorizontalOverflow,
  openWorkspace,
  read,
  seedWorkspace,
  workspaceUrl,
} from '../support/enquiryWorkspace.js'
import { resetProtection } from '../support/forms.js'
import { staffApi, uniqueName } from '../support/staff.js'

const LIST_URL = /\/admin\/collections\/quote-requests(\?.*)?$/

let records
let salesUser
let adminUser
let seed

test.beforeAll(async () => {
  seed = await seedWorkspace()
  ;({ records, salesUser, adminUser } = seed)
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  if (seed) await cleanWorkspace(seed)
})

function holdSaves(page, record) {
  const held = []
  let count = 0
  const ready = page.route(`**${apiUrl(record)}?depth=0`, async (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback()
    count += 1
    held.push(route)
  })
  return {
    ready,
    count: () => count,
    release: async () => {
      await expect.poll(() => held.length).toBeGreaterThan(0)
      for (const route of held.splice(0)) await route.continue()
    },
  }
}

async function sidebarLink(page) {
  const link = page.locator('#nav-quote-requests')
  if (await link.evaluate((element) => Boolean(element.closest('[inert]')))) {
    await page.locator('.nav-toggler').first().click()
  }
  await expect(link).toBeVisible()
  await expect
    .poll(() => link.evaluate((element) => Boolean(element.closest('[inert]'))))
    .toBe(false)
  return link
}

test('edits made while a save is pending stay as an unsaved draft and one click saves once', async ({
  browser,
}) => {
  const admin = await staffApi('admin')
  const record = records.quote
  const before = await read(admin, record)
  const { context, page, workspace } = await openWorkspace(browser, record)
  try {
    const saves = holdSaves(page, record)
    await saves.ready
    const notes = workspace.getByLabel('Notes internes')
    const assigned = workspace.getByLabel('Responsable')
    const submitted = `Note envoyée — ${uniqueName('envoi')}`
    const newer = `Note plus récente — ${uniqueName('suite')}`
    await notes.fill(submitted)
    await workspace.locator('form').evaluate((form) => {
      const button = form.querySelector('button[type="submit"]')
      button.click()
      button.click()
      form.requestSubmit()
    })
    await expect(workspace.getByRole('status')).toHaveText('Enregistrement…')
    await workspace.locator('form').evaluate((form) => form.requestSubmit())
    await expect(notes).toBeEditable()
    await notes.fill(newer)
    await assigned.selectOption(String(adminUser.id))
    await saves.release()
    await expect(workspace.getByRole('status')).toHaveText(
      'Modifications enregistrées. Vos changements plus récents ne sont pas encore enregistrés.',
    )
    expect(saves.count()).toBe(1)
    expect(await read(admin, record)).toMatchObject({
      internalNotes: submitted,
      revision: before.revision + 1,
    })
    await expect(notes).toHaveValue(newer)
    await expect(assigned).toHaveValue(String(adminUser.id))

    await page.unroute(`**${apiUrl(record)}?depth=0`)
    await workspace.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(workspace.getByRole('status')).toHaveText('Modifications enregistrées.')
    expect(await read(admin, record)).toMatchObject({
      internalNotes: newer,
      assignedTo: adminUser.id,
      revision: before.revision + 2,
    })
  } finally {
    await context.close()
  }
})

test('internal navigation asks before leaving unsaved notes and keeps them on stay', async ({
  browser,
}) => {
  const record = records.quote
  const { context, page, workspace } = await openWorkspace(browser, record)
  try {
    const notes = workspace.getByLabel('Notes internes')
    const draft = `Brouillon à garder\n— ${uniqueName('reste')}`
    await notes.fill(draft)
    await (await sidebarLink(page)).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Quitter sans enregistrer ?')
    await dialog.getByRole('button', { name: 'Rester sur la demande' }).click()
    await expect(dialog).toHaveCount(0)
    expect(new URL(page.url()).pathname).toBe(workspaceUrl(record))
    await expect(notes).toHaveValue(draft)

    const breadcrumb = page.locator('.step-nav a[href$="/collections/quote-requests"]')
    await breadcrumb.click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Quitter sans enregistrer' }).click()
    await page.waitForURL(LIST_URL)
    await page.goto(workspaceUrl(record))
    await expect(notes).not.toHaveValue(draft)
    await expect(workspace.getByText('Brouillon non enregistré restauré.')).toHaveCount(0)

    await notes.fill('Note propre')
    await workspace.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(workspace.getByRole('status')).toHaveText('Modifications enregistrées.')
    await breadcrumb.click()
    await page.waitForURL(LIST_URL)
    await expect(dialog).toHaveCount(0)
  } finally {
    await context.close()
  }
})

test('browser back and reload never silently lose the draft', async ({ browser }) => {
  const record = records.contact
  const { context, page, workspace } = await openWorkspace(browser, record)
  try {
    const notes = workspace.getByLabel('Notes internes')
    const draft = `Brouillon avant retour — ${uniqueName('retour')}`
    await page.goto(`/admin/collections/quote-requests?where[id][equals]=${record.id}`)
    await page
      .locator(`table a[href$="${workspaceUrl(record)}"]`)
      .first()
      .click()
    await page.waitForURL((url) => url.pathname === workspaceUrl(record))
    await notes.fill(draft)
    await page.goBack()
    await page.waitForURL(LIST_URL)
    await page.goForward()
    await page.waitForURL((url) => url.pathname === workspaceUrl(record))
    await expect(notes).toHaveValue(draft)
    const restored = workspace.getByText('Brouillon non enregistré restauré.')

    const dialogs = []
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.type())
      await dialog.accept()
    })
    const reloaded = `Brouillon avant rechargement — ${uniqueName('recharge')}`
    await notes.fill(reloaded)
    await page.reload()
    expect(dialogs).toEqual(['beforeunload'])
    await expect(restored).toBeVisible()
    await expect(notes).toHaveValue(reloaded)
    await workspace.getByRole('button', { name: 'Abandonner le brouillon' }).click()
    await expect(notes).toHaveValue(
      (await read(await staffApi('admin'), record)).internalNotes ?? '',
    )
    await expect(restored).toHaveCount(0)
    await page.reload()
    expect(dialogs).toEqual(['beforeunload'])
    await expect(restored).toHaveCount(0)
  } finally {
    await context.close()
  }
})

test('a conflict draft is protected and Arabic navigation works by keyboard', async ({
  browser,
}) => {
  const adminApi = await staffApi('admin')
  const record = records.legacy
  const { context, page, workspace } = await openWorkspace(browser, record, { locale: 'ar' })
  try {
    const notes = workspace.getByLabel('ملاحظات داخلية')
    const draft = `مسودة المبيعات — ${uniqueName('مسودة')}`
    await notes.fill(draft)
    const accepted = await adminApi.patch(apiUrl(record), {
      data: { internalNotes: 'ملاحظة المدير', revision: await current(adminApi, record) },
    })
    expect(accepted.status()).toBe(200)
    await workspace.getByRole('button', { name: 'حفظ' }).click()
    await expect(workspace.getByRole('alert')).toBeVisible()

    const breadcrumb = page.locator('.step-nav a[href$="/collections/quote-requests"]')
    await breadcrumb.focus()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('المغادرة دون حفظ؟')
    const stay = dialog.getByRole('button', { name: 'البقاء في الطلب' })
    await stay.focus()
    await expect(stay).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    expect(new URL(page.url()).pathname).toBe(workspaceUrl(record))
    await expect(notes).toHaveValue(draft)
    await expect(workspace.getByRole('alert')).toBeVisible()
    expect(await read(adminApi, record)).toMatchObject({ internalNotes: 'ملاحظة المدير' })
  } finally {
    await context.close()
  }
})

test('the Arabic mobile header keeps the breadcrumb usable and Escape keeps the draft', async ({
  browser,
}) => {
  const record = records.contact
  const { context, page, workspace } = await openWorkspace(browser, record, {
    locale: 'ar',
    viewport: { width: 390, height: 844 },
  })
  try {
    await expectNoHorizontalOverflow(page)
    const notes = workspace.getByLabel('ملاحظات داخلية')
    const draft = `مسودة على الهاتف — ${uniqueName('هاتف')}`
    await notes.fill(draft)
    await page.locator('.step-nav a[href$="/collections/quote-requests"]').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('المغادرة دون حفظ؟')
    await expect(dialog.getByRole('button', { name: 'البقاء في الطلب' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    expect(new URL(page.url()).pathname).toBe(workspaceUrl(record))
    await expect(notes).toHaveValue(draft)
    await expectNoHorizontalOverflow(page)
  } finally {
    await context.close()
  }
})

test('assignment accepts only administrators and sales staff, single or bulk', async () => {
  const [sales, editor] = await Promise.all([staffApi('sales'), staffApi('editor')])
  const editorUser = (await (await editor.get('/api/users/me')).json()).user
  const record = records.contact
  const bulkUrl = `/api/quote-requests?where[id][equals]=${record.id}`
  const start = await read(sales, record)
  const unchanged = async () => {
    const now = await read(sales, record)
    expect(now.assignedTo ?? null).toBe(start.assignedTo ?? null)
    expect(now.revision).toBe(start.revision)
  }

  for (const assignedTo of [editorUser.id, 987654321]) {
    const single = await sales.patch(apiUrl(record), {
      data: { assignedTo, revision: start.revision },
    })
    expect(single.status()).toBe(400)
    expect(JSON.stringify(await single.json())).toContain('assignedTo')
    await unchanged()
    const bulk = await sales.patch(bulkUrl, { data: { assignedTo, revision: start.revision } })
    expect(bulk.status()).toBe(400)
    await unchanged()
  }

  let revision = start.revision
  for (const [url, assignedTo] of [
    [apiUrl(record), adminUser.id],
    [bulkUrl, salesUser.id],
    [apiUrl(record), null],
  ]) {
    const response = await sales.patch(url, { data: { assignedTo, revision } })
    expect(response.status()).toBe(200)
    revision += 1
    expect(await read(sales, record)).toMatchObject({ assignedTo, revision })
  }
})
