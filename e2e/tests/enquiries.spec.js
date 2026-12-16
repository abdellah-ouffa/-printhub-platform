import { expect, test } from '@playwright/test'
import { createPdf } from '../support/pdf.js'
import { staffApi, uniqueName, visitorApi } from '../support/staff.js'
import { resetProtection } from '../support/forms.js'

test.beforeEach(() => resetProtection())

const PDF = {
  name: 'plan client.pdf',
  mimeType: 'application/pdf',
  buffer: createPdf(),
}

async function findQuote(api, reference) {
  const { docs } = await (
    await api.get(`/api/quote-requests?where[reference][equals]=${reference}&depth=1`)
  ).json()
  return docs[0]
}

test('a gallery choice reaches the saved quote with its protected file', async ({ page }) => {
  const [sales, admin, editor, visitor] = await Promise.all([
    staffApi('sales'),
    staffApi('admin'),
    staffApi('editor'),
    visitorApi(),
  ])
  const name = uniqueName('Client galerie')
  await page.goto('/fr/catalogue/paper-bags')
  await page.locator('.thumb').nth(2).click()
  await page.getByRole('link', { name: /devis pour ce produit/i }).click()
  await page.waitForURL(/\/fr\/quote\?category=\d+&image=\d+/)
  await expect(page.locator('.picked')).toContainText('ivoire')
  await expect(page.getByRole('radio', { name: 'Sacs en papier', exact: true })).toBeChecked()
  await page.locator('.form input[name="name"]').fill(name)
  await page.locator('input[name="contact"]').fill('+212 6 00 00 00 00')
  await page.locator('input[name="attachments"]').setInputFiles(PDF)
  await page.locator('.form button[type="submit"]').click()
  await expect(page.locator('.form--sent')).toBeVisible()
  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]

  const quote = await findQuote(sales, reference)
  expect(quote.name).toBe(name)
  expect(quote.category.slug).toBe('paper-bags')
  expect(quote.image.filename).toContain('paper-bags-angled')
  const file = quote.artwork.docs[0]
  const fileUrl =
    file.url ?? (await (await sales.get(`/api/enquiry-artwork/${file.id ?? file}`)).json()).url
  expect((await visitor.get(fileUrl)).status()).toBe(403)
  expect((await editor.get(fileUrl)).status()).toBe(403)
  const download = await sales.get(fileUrl)
  expect(download.status()).toBe(200)
  expect(download.headers()['cache-control']).toContain('no-store')
  expect(download.headers()['content-disposition']).toContain('attachment')

  await sales.patch(`/api/quote-requests/${quote.id}`, {
    data: { status: 'in-progress', name: 'Changé', revision: quote.revision },
  })
  const updated = await findQuote(sales, reference)
  expect(updated.name).toBe(name)
  expect(updated.history.map((entry) => entry.status)).toEqual(['new', 'in-progress'])

  expect((await admin.delete(`/api/quote-requests/${quote.id}`)).ok()).toBe(true)
  expect((await admin.get(fileUrl)).ok()).toBe(false)
})

test('a contact message is saved without a preselected service @responsive', async ({ page }) => {
  const admin = await staffApi('admin')
  const name = uniqueName('Message contact')
  await page.goto('/fr/contact')
  await expect(page.locator('input[name="service"]:checked')).toHaveCount(0)
  await page.locator('.form button[type="submit"]').click()
  const summary = page.getByRole('group', { name: 'Vérifiez ces points avant l’envoi' })
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveText([
    'Indiquez votre nom.',
    'Indiquez un téléphone ou un e-mail valide.',
    'Écrivez votre message.',
  ])
  await summary.getByRole('link').first().click()
  await expect(page.locator('.form input[name="name"]')).toBeFocused()
  await page.locator('.form input[name="name"]').fill(name)
  await page.locator('.form input[name="contact"]').fill('client@example.com')
  await page.locator('.form textarea').fill('Bonjour, une question.')
  await page.locator('.form button[type="submit"]').click()
  await expect(page.locator('.form--sent')).toContainText('Message bien reçu.')
  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]
  const saved = await findQuote(admin, reference)
  expect(saved).toMatchObject({ name, message: 'Bonjour, une question.', service: null })
  expect((await admin.delete(`/api/quote-requests/${saved.id}`)).ok()).toBe(true)
})

test('an incomplete request explains what is missing', async ({ page }) => {
  await page.goto('/en/quote')
  await page.locator('.form button[type="submit"]').click()
  const summary = page.getByRole('group', { name: 'Check these points before sending' })
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveText([
    'Enter your name.',
    'Enter a valid phone number or email.',
  ])
  await page.keyboard.press('Tab')
  await expect(summary.getByRole('link').first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('.form input[name="name"]')).toBeFocused()
  await expect(page.locator('.form .field__error', { hasText: 'Enter your name.' })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('')
})

test('newsletter and reviews are stored, and reviews wait for moderation', async ({ page }) => {
  const admin = await staffApi('admin')
  const email = `${uniqueName('essai').replace(' ', '-')}@example.test`
  await page.goto('/fr/news')
  await page.locator('#newsletter-email').fill(email)
  await page.locator('.newsletter input[name="consent"]').check()
  await page.locator('.newsletter button').click()
  await expect(page.locator('#newsletter-status')).toContainText('enregistrée')
  const subscribers = await (
    await admin.get(`/api/newsletter-subscribers?where[email][equals]=${email}`)
  ).json()
  expect(subscribers.totalDocs).toBe(1)
  await admin.delete(`/api/newsletter-subscribers/${subscribers.docs[0].id}`)

  const name = uniqueName('Avis essai')
  await page.locator('.avis-fab').click()
  await page.locator('label[for="avis-note-4"]').click()
  await page.locator('#review-name').fill(name)
  await page.locator('#review-comment').fill('Un commentaire de vérification assez long.')
  await page.locator('.avis input[name="consent"]').check()
  await page.locator('.avis__form button[type="submit"]').click()
  await expect(page.locator('.avis__thanks')).toBeVisible()
  const { docs } = await (await admin.get('/api/reviews?sort=-createdAt&limit=1')).json()
  expect(docs[0]).toMatchObject({ name, rating: 4, moderation: 'pending' })
  expect(await (await page.request.get('/fr')).text()).not.toContain(name)
  await admin.patch(`/api/reviews/${docs[0].id}`, { data: { moderation: 'approved' } })
  expect(await (await page.request.get('/fr')).text()).toContain(name)
  await admin.delete(`/api/reviews/${docs[0].id}`)
})
