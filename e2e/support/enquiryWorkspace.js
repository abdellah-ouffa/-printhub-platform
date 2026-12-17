import { expect } from '@playwright/test'
import {
  artworkFile,
  assertCleanedUp,
  findQuote,
  removeCustomers,
  removeQuotes,
  requireDisposableStack,
  sendQuote,
  signUp,
} from './accounts.js'
import { resetProtection } from './forms.js'
import { sql } from './rowLocks.js'
import { logInToAdmin, staffApi, uniqueName, visitorApi } from './staff.js'

export const HOSTILE =
  '<img src=x onerror="window.__enquiryXss=1"><script>window.__enquiryXss=2</script>'
export const FRENCH = [
  'Bonjour,\nNous ouvrons une boutique à Marrakech.',
  `Il nous faut une enseigne ${'lumineuse'.repeat(24)} pour la façade.`,
  HOSTILE,
].join('\n\n')
export const ARABIC = [
  'السلام عليكم،\nنرغب في طباعة لافتة كبيرة للمحل.',
  'هل يمكن إرسال عرض سعر مع مدة التنفيذ وطريقة التركيب؟ '.repeat(8).trim(),
].join('\n\n')
export const ENGLISH = [
  'Hello,\nThis request arrived before contact and quote forms were separated.',
  'We need stickers for a pop-up event and posters for the entrance. '.repeat(6).trim(),
].join('\n\n')
export const LONG_FILENAME = `${'plan-de-facade-version-finale-'.repeat(6)}.pdf`

export const workspaceUrl = (record) => `/admin/collections/quote-requests/${record.id}`
export const apiUrl = (record) => `/api/quote-requests/${record.id}`

export async function current(api, record) {
  return (await (await api.get(`${apiUrl(record)}?depth=0`)).json()).revision
}

export async function read(api, record) {
  return (await api.get(`${apiUrl(record)}?depth=0`)).json()
}

export function revisionErrors(body) {
  return body.errors.flatMap((error) => error.data?.errors ?? []).map((error) => error.path)
}

export async function openWorkspace(browser, record, options = {}) {
  const context = await browser.newContext({ locale: 'fr', ...options })
  const page = await context.newPage()
  await logInToAdmin(page, 'sales')
  await page.goto(workspaceUrl(record))
  await expect(page.locator('article.printhub-enquiry')).toBeVisible()
  return { context, page, workspace: page.locator('article.printhub-enquiry') }
}

export const staffStatus = (workspace) =>
  workspace.getByRole('region', { name: 'Espace équipe' }).getByRole('status')

export async function expectNoHorizontalOverflow(page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

export async function seedWorkspace() {
  requireDisposableStack()
  resetProtection()
  const records = {}
  const [sales, admin] = await Promise.all([staffApi('sales'), staffApi('admin')])
  const salesUser = (await (await sales.get('/api/users/me')).json()).user
  const adminUser = (await (await admin.get('/api/users/me')).json()).user
  const owner = await signUp('Espace atelier')
  const quoteReference = await sendQuote(
    owner.api,
    {
      kind: 'quote',
      submissionKey: crypto.randomUUID(),
      locale: 'fr',
      name: uniqueName('Espace devis'),
      contact: owner.email,
      message: FRENCH,
      dimensions: '3 x 0,8 m',
      deadline: 'one-month',
    },
    artworkFile(2048),
  )
  records.quote = await findQuote(sales, quoteReference)
  const contactReference = await sendQuote(await visitorApi(), {
    kind: 'contact',
    submissionKey: crypto.randomUUID(),
    locale: 'ar',
    name: 'سارة بنعلي',
    contact: '+212 6 12 34 56 78',
    message: ARABIC,
  })
  records.contact = await findQuote(sales, contactReference)
  const reference = `PH-LEGACY-${Date.now().toString(36).toUpperCase()}`
  const id = Number(
    sql(`INSERT INTO quote_requests (kind, reference, submission_key, name, contact, locale, message, deadline, status)
      VALUES ('unclassified', '${reference}', '${crypto.randomUUID()}', 'Legacy Customer', 'legacy@example.test', 'en', '${ENGLISH}', 'flexible', 'new')
      RETURNING id`).split('\n')[0],
  )
  sql(`INSERT INTO enquiry_artwork (quote_id, url, filename, mime_type, filesize)
    VALUES (${id}, '/api/enquiry-artwork/file/${LONG_FILENAME}', '${LONG_FILENAME}', 'application/pdf', 3145728)`)
  records.legacy = { id, reference }
  return { records, owner, salesUser, adminUser }
}

export async function cleanWorkspace({ records, owner }) {
  const admin = await staffApi('admin')
  if (records.legacy) {
    sql(`DELETE FROM enquiry_artwork WHERE quote_id = ${records.legacy.id};
      DELETE FROM quote_requests WHERE id = ${records.legacy.id}`)
  }
  assertCleanedUp([
    ...(records.contact ? await removeQuotes(admin, [records.contact.id]) : []),
    ...(owner ? await removeCustomers(admin, [owner.email]) : []),
  ])
}
