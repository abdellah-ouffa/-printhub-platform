import { expect, test } from '@playwright/test'
import {
  apiUrl,
  cleanWorkspace,
  current,
  expectNoHorizontalOverflow,
  HOSTILE,
  LONG_FILENAME,
  openWorkspace,
  seedWorkspace,
  workspaceUrl,
} from '../support/enquiryWorkspace.js'
import { resetProtection } from '../support/forms.js'
import { BASE_URL, credentialsFor, logInToAdmin, staffApi, visitorApi } from '../support/staff.js'

let records
let owner
let seed

test.beforeAll(async () => {
  seed = await seedWorkspace()
  ;({ records, owner } = seed)
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  if (seed) await cleanWorkspace(seed)
})

test('sales read a structured quote with escaped customer text', async ({ browser }) => {
  const { context, page, workspace } = await openWorkspace(browser, records.quote)
  let dialogs = 0
  page.on('dialog', async (dialog) => {
    dialogs += 1
    await dialog.dismiss()
  })
  try {
    await expect(workspace.locator('.printhub-enquiry__kind')).toHaveText('Demande de devis')
    await expect(workspace.locator('.printhub-enquiry__status')).toHaveText('Nouvelle')
    await expect(workspace.locator('.printhub-enquiry__reference')).toHaveText(
      records.quote.reference,
    )
    await expect(workspace.locator('h2')).toHaveText([
      'Demande',
      'Message original',
      'Fichiers du client',
      'Espace équipe',
      'Alerte e-mail à l’équipe',
      'Client',
      'Historique',
    ])
    await expect(workspace.locator('a.printhub-enquiry__contact')).toHaveAttribute(
      'href',
      `mailto:${owner.email}`,
    )
    await expect(workspace.getByText('Saisi dans le formulaire, non vérifié.')).toBeVisible()
    await expect(workspace.getByText('Compte client relié')).toBeVisible()
    await expect(workspace.getByText(owner.name, { exact: true })).toBeVisible()
    await expect(workspace.locator('.printhub-enquiry__details')).toContainText('3 x 0,8 m')
    await expect(workspace.locator('.printhub-enquiry__details')).toContainText('Sous 1 mois')

    const paragraphs = workspace.locator('.printhub-enquiry__message p')
    await expect(paragraphs).toHaveCount(3)
    expect(await paragraphs.first().innerText()).toBe(
      'Bonjour,\nNous ouvrons une boutique à Marrakech.',
    )
    await expect(paragraphs.nth(2)).toHaveText(HOSTILE)
    await expect(workspace.locator('.printhub-enquiry__message :is(img, script)')).toHaveCount(0)
    expect(await page.evaluate(() => window.__enquiryXss)).toBeUndefined()
    expect(dialogs).toBe(0)

    const files = workspace.locator('.printhub-enquiry__files li')
    await expect(files).toHaveCount(1)
    await expect(files.locator('.printhub-enquiry__filename')).toHaveText(/^[0-9a-f-]{36}\.pdf$/)
    await expect(files).toContainText('PDF')
    await expect(workspace.locator('.printhub-enquiry__files img')).toHaveCount(0)
    const href = await files.getByRole('link').getAttribute('href')
    expect(new URL(href, BASE_URL).origin).toBe(new URL(BASE_URL).origin)
    expect(new URL(href, BASE_URL).pathname).toMatch(
      /^\/api\/enquiry-artwork\/file\/[0-9a-f-]{36}\.pdf$/,
    )
    const [saved] = await Promise.all([
      page.waitForEvent('download'),
      files.getByRole('link').click(),
    ])
    expect(await saved.failure()).toBeNull()
    expect(saved.suggestedFilename()).toMatch(/^[0-9a-f-]{36}\.pdf$/)
    const download = await page.request.get(href, {
      headers: { Origin: new URL(BASE_URL).origin },
    })
    expect(download.status()).toBe(200)
    expect(download.headers()['cache-control']).toContain('no-store')
    expect(download.headers()['content-disposition']).toContain('attachment')
    await expect(workspace.getByText(/n’ont pas été analysés par un antivirus/)).toBeVisible()
    const html = await page.content()
    expect(html).not.toContain(credentialsFor('admin').email)
    await expectNoHorizontalOverflow(page)
  } finally {
    await context.close()
  }
})

test('an Arabic contact message hides quote details and reads right to left', async ({
  browser,
}) => {
  const { context, page, workspace } = await openWorkspace(browser, records.contact, {
    locale: 'ar',
    viewport: { width: 390, height: 844 },
  })
  try {
    await expect(page.locator('html')).toHaveAttribute('dir', /^rtl$/i)
    await expect(workspace.locator('.printhub-enquiry__kind')).toHaveText('رسالة تواصل')
    await expect(workspace.locator('.printhub-enquiry__details')).toHaveCount(0)
    await expect(workspace.getByText('المقاسات أو الكمية')).toHaveCount(0)
    await expect(workspace.getByText('الموعد المطلوب')).toHaveCount(0)
    await expect(workspace.getByText('لا توجد تفاصيل إضافية.')).toBeVisible()
    const phone = workspace.locator('a.printhub-enquiry__contact')
    await expect(phone).toHaveAttribute('href', 'tel:+212612345678')
    await expect(phone).toHaveAttribute('dir', 'ltr')
    await expect(workspace.getByText('أُرسل بدون حساب عميل.')).toBeVisible()
    await expect(workspace.getByText('لا توجد ملفات مرفقة.')).toBeVisible()
    const paragraphs = workspace.locator('.printhub-enquiry__message p')
    await expect(paragraphs).toHaveCount(2)
    expect(await paragraphs.first().evaluate((node) => getComputedStyle(node).direction)).toBe(
      'rtl',
    )
    await expect(workspace.locator('select').first()).toBeVisible()
    await expectNoHorizontalOverflow(page)
  } finally {
    await context.close()
  }
})

test('an unclassified request explains its type and keeps long filenames inside the page', async ({
  browser,
}) => {
  const { context, page, workspace } = await openWorkspace(browser, records.legacy, {
    locale: 'en',
    viewport: { width: 390, height: 844 },
  })
  try {
    await expect(workspace.locator('.printhub-enquiry__kind')).toHaveText('To classify')
    await expect(workspace.getByText(/Type to confirm/)).toBeVisible()
    await expect(workspace.getByLabel('Request type')).toHaveValue('unclassified')
    await expect(workspace.getByLabel('Request type').locator('option')).toHaveText([
      'Leave to classify',
      'Contact message',
      'Quote request',
    ])
    await expect(workspace.locator('.printhub-enquiry__details')).toHaveCount(0)
    await expect(workspace.locator('.printhub-enquiry__filename')).toHaveText(LONG_FILENAME)
    await expect(workspace.locator('.printhub-enquiry__files')).toContainText('3 MB')
    await expect(workspace.locator('.printhub-enquiry__message p')).toHaveCount(2)
    await expectNoHorizontalOverflow(page)
  } finally {
    await context.close()
  }
})

test('only sales and admins reach the workspace and its data', async ({ browser }) => {
  const [sales, editor, visitor] = await Promise.all([
    staffApi('sales'),
    staffApi('editor'),
    visitorApi(),
  ])
  const record = records.quote
  const secret = await sales.patch(apiUrl(record), {
    data: { internalNotes: 'Note après le lot', revision: await current(sales, record) },
  })
  expect(secret.status()).toBe(200)
  for (const api of [editor, visitor, owner.api]) {
    expect((await api.get(`${apiUrl(record)}?depth=0`)).status()).toBe(403)
    expect(
      (
        await api.patch(apiUrl(record), { data: { internalNotes: 'Intrus', revision: 0 } })
      ).status(),
    ).toBe(403)
    const page = await api.get(workspaceUrl(record))
    const body = await page.text()
    expect(body).not.toContain('Nous ouvrons une boutique')
    expect(body).not.toContain('Note après le lot')
  }

  const anonymous = await (await browser.newContext()).newPage()
  await anonymous.goto(workspaceUrl(record))
  await expect(anonymous).toHaveURL(/\/admin\/login/)
  await expect(anonymous.locator('article.printhub-enquiry')).toHaveCount(0)
  await anonymous.context().close()

  const context = await browser.newContext({ locale: 'fr' })
  const page = await context.newPage()
  try {
    await logInToAdmin(page, 'editor')
    await page.goto(workspaceUrl(record))
    await expect(page.locator('.printhub-enquiry__staff')).toHaveCount(0)
    await expect(page.getByText('Nous ouvrons une boutique')).toHaveCount(0)
    await expect(page.getByText('Note après le lot')).toHaveCount(0)
  } finally {
    await context.close()
  }
})
