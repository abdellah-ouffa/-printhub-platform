import { expect, test } from '@playwright/test'
import {
  assertCleanedUp,
  findQuote,
  quoteFields,
  removeCustomers,
  removeQuotes,
  sendQuote,
  signUp,
} from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { BASE_URL, logInToAdmin, staffApi, visitorApi } from '../support/staff.js'

const MESSAGE = 'Bonjour, merci de garder ce texte tel quel : 3 × 2 m, « œillets ».'

let admin
let sales
let record
let service

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  resetProtection()
  ;[admin, sales] = await Promise.all([staffApi('admin'), staffApi('sales')])
  const { docs } = await (await admin.get('/api/services?limit=50&depth=0&locale=fr')).json()
  const titles = await Promise.all(
    docs.map(async (doc) => {
      const english = await (await admin.get(`/api/services/${doc.id}?depth=0&locale=en`)).json()
      return { id: doc.id, fr: doc.title, en: english.title }
    }),
  )
  service = titles.find((entry) => entry.fr && entry.en && entry.fr !== entry.en)
  expect(service, 'a service with distinct French and English titles').toBeTruthy()
  const reference = await sendQuote(
    await visitorApi(),
    quoteFields({ name: 'Langue interface', message: MESSAGE, service: String(service.id) }),
  )
  record = await findQuote(sales, reference)
})

test.afterAll(async () => {
  if (record) assertCleanedUp(await removeQuotes(admin, [record.id]))
})

const languageSelect = (page, label) => page.getByLabel(label, { exact: true })

async function languageCookie(context) {
  return (await context.cookies(BASE_URL)).find((cookie) => cookie.name === 'payload-lng')?.value
}

test('first sign-in follows the browser language and falls back to French', async ({ browser }) => {
  for (const [locale, label, group] of [
    ['en-GB', 'Interface language', 'Requests'],
    ['de-DE', 'Langue de l’interface', 'Demandes'],
  ]) {
    const context = await browser.newContext({ locale })
    const page = await context.newPage()
    try {
      await logInToAdmin(page, 'sales')
      await expect(languageSelect(page, label)).toBeVisible()
      await expect(page.locator('.nav__wrap')).toContainText(group)
      expect(await languageCookie(context)).toBeUndefined()
    } finally {
      await context.close()
    }
  }
})

test('the chosen interface language persists and stays independent of the content language', async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: 'en-GB' })
  const page = await context.newPage()
  try {
    await logInToAdmin(page, 'sales')
    const english = languageSelect(page, 'Interface language')
    await expect(english).toHaveValue('en')
    await english.focus()
    await english.selectOption('fr')
    const french = languageSelect(page, 'Langue de l’interface')
    await expect(french).toHaveValue('fr')
    expect(await languageCookie(context)).toBe('fr')

    await page.goto('/admin/collections/quote-requests')
    await expect(page.locator('.localizer')).toContainText('Langue du contenu')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Demandes reçues')
    await expect(page.locator('.printhub-enquiry-views')).toContainText('Toutes les demandes')
    await expect(page.locator('thead')).toContainText('Référence')
    await expect(page.locator('thead')).toContainText('Téléphone ou e-mail')
    await expect(page.locator('tbody .cell-createdAt').first()).not.toContainText(/AM|PM/)

    await page.reload()
    await expect(languageSelect(page, 'Langue de l’interface')).toHaveValue('fr')

    await page.goto(`/admin/collections/quote-requests/${record.id}?locale=en`)
    const workspace = page.locator('article.printhub-enquiry')
    await expect(workspace.locator('h2').first()).toHaveText('Demande')
    await expect(languageSelect(page, 'Langue de l’interface')).toHaveValue('fr')
    await expect(workspace.locator('.printhub-enquiry__details')).toContainText(service.en)
    expect(await languageCookie(context)).toBe('fr')

    await page.goto(`/admin/collections/quote-requests/${record.id}?locale=fr`)
    await expect(workspace.locator('.printhub-enquiry__details')).toContainText(service.fr)

    await page.goto('/admin/logout')
    await page.waitForURL(/\/admin\/login/)
    await logInToAdmin(page, 'sales')
    await expect(languageSelect(page, 'Langue de l’interface')).toHaveValue('fr')
    await expect(page.locator('.nav__wrap')).toContainText('Demandes')
  } finally {
    await context.close()
  }
})

test('Arabic interface reads right to left with coherent labels and unchanged customer text', async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: 'fr' })
  const page = await context.newPage()
  try {
    await logInToAdmin(page, 'sales')
    await languageSelect(page, 'Langue de l’interface').selectOption('ar')
    await expect(languageSelect(page, 'لغة الواجهة')).toHaveValue('ar')
    await expect(page.locator('html')).toHaveAttribute('dir', /^rtl$/i)
    await expect(page.locator('.nav__wrap')).toContainText('الطلبات')
    await expect(page.locator('.nav__wrap')).toContainText('ملفات العملاء')

    await page.goto(`/admin/collections/quote-requests/${record.id}?locale=fr`)
    const workspace = page.locator('article.printhub-enquiry')
    await expect(workspace.locator('.printhub-enquiry__kind')).toHaveText('طلب عرض سعر')
    await expect(workspace.locator('.printhub-enquiry__status')).toHaveText('جديد')
    await expect(workspace.locator('h2')).toHaveText([
      'الطلب',
      'الرسالة الأصلية',
      'ملفات العميل',
      'مساحة الفريق',
      'تنبيه الفريق بالبريد',
      'العميل',
      'السجل',
    ])
    await expect(workspace.locator('.printhub-enquiry__details')).toContainText(service.fr)
    await expect(workspace.locator('.printhub-enquiry__message')).toHaveText(MESSAGE)
    await expect(workspace.locator('.printhub-enquiry__reference')).toHaveText(record.reference)
    const alerts = workspace.getByRole('region', { name: 'تنبيه الفريق بالبريد' })
    await expect(alerts.locator('dt')).toContainText(['التوجيه', 'خدمة الإرسال'])
  } finally {
    await context.close()
  }
})

test('customers and editors never reach alert settings or request records', async ({ browser }) => {
  const [editor, visitor, customer] = await Promise.all([
    staffApi('editor'),
    visitorApi(),
    signUp('Langue privee'),
  ])
  try {
    for (const api of [editor, visitor, customer.api]) {
      expect((await api.get('/api/globals/notification-settings')).status()).toBe(403)
      expect((await api.get(`/api/quote-requests/${record.id}?depth=0`)).status()).toBe(403)
      expect((await api.get('/api/enquiry-artwork?limit=1')).status()).toBe(403)
    }
  } finally {
    assertCleanedUp(await removeCustomers(admin, [customer.email]))
  }
  const context = await browser.newContext({ locale: 'en-GB' })
  const page = await context.newPage()
  try {
    await logInToAdmin(page, 'editor')
    await expect(languageSelect(page, 'Interface language')).toBeVisible()
    await expect(page.locator('.nav__wrap')).not.toContainText('Email alerts')
    await expect(page.locator('.nav__wrap')).not.toContainText('Enquiries')
    await page.goto('/admin/globals/notification-settings')
    await expect(page.locator('input[name="quoteRecipients"], textarea')).toHaveCount(0)
  } finally {
    await context.close()
  }
})
