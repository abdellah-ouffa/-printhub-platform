import path from 'node:path'
import { expect, test } from '@playwright/test'
import { logInToAdmin, staffApi, uniqueName } from '../support/staff.js'
import { resetProtection } from '../support/forms.js'

test.beforeEach(() => resetProtection())

const IMAGE = path.resolve(import.meta.dirname, '../../demo-content/images/flyers-tabletop.webp')
const IMAGE_ALT = 'Image ajoutée pendant un essai'
const published = (page) =>
  page.getByText(/publié|mis à jour|succès|published|updated|success/i).first()

test.setTimeout(240_000)

test('an editor creates, previews, publishes and hides a category in the admin', async ({
  page,
  browser,
}) => {
  const title = uniqueName('Carnets essai')
  const slug = title.toLowerCase().replaceAll(' ', '-')
  const visitor = await (await browser.newContext()).newPage()

  await logInToAdmin(page, 'editor')
  await page.goto('/admin/collections/categories/create?locale=fr')
  await page.locator('#field-title').fill(title)
  await page.locator('#field-summary').fill('Carnets créés pendant un essai de publication.')
  await page.locator('#field-gallery .array-field__add-row').click()
  await page
    .locator('#field-gallery .upload__createNewToggler, #field-gallery button:has-text("Créer")')
    .first()
    .click()
  const drawer = page.locator('.drawer[open], dialog[open]').last()
  await drawer.locator('input[type="file"]').setInputFiles(IMAGE)
  await drawer.locator('#field-alt').fill(IMAGE_ALT)
  await drawer.locator('#action-save').click()
  await expect(drawer.locator('#field-alt')).toBeHidden({ timeout: 60_000 })
  await expect(
    page
      .locator('#field-gallery .upload-relationship-details, #field-gallery .file-details')
      .first(),
  ).toBeVisible()

  await page.locator('#action-save-draft').click()
  await page.waitForURL(/categories\/\d+/)
  const id = /categories\/(\d+)/.exec(page.url())[1]
  expect((await visitor.goto(`/fr/catalogue/${slug}`)).status()).toBe(404)

  await page.goto(`/preview?collection=categories&id=${id}&locale=fr`)
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.locator('.notice-bar--preview')).toBeVisible()
  expect((await visitor.goto(`/fr/catalogue/${slug}`)).status()).toBe(404)

  await page.goto(`/admin/collections/categories/${id}?locale=fr`)
  await page.locator('#action-save').click()
  await expect(published(page)).toBeVisible()
  await expect
    .poll(async () => (await visitor.goto(`/fr/catalogue/${slug}`)).status(), { timeout: 10_000 })
    .toBe(200)
  await expect(visitor.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(visitor.locator('.gallery__img')).toHaveJSProperty('complete', true)
  await visitor.goto('/fr/catalogue')
  await expect(visitor.getByRole('heading', { name: title })).toBeVisible()

  const editor = await staffApi('editor')
  await editor.patch(`/api/categories/${id}?locale=fr`, {
    data: { visibility: 'archived', _status: 'published' },
  })
  expect((await visitor.goto(`/fr/catalogue/${slug}`)).status()).toBe(404)
  const admin = await staffApi('admin')
  expect((await admin.delete(`/api/categories/${id}`)).ok()).toBe(true)
  const uploads = `/api/media?where[alt][equals]=${encodeURIComponent(IMAGE_ALT)}&locale=fr`
  expect((await admin.delete(uploads)).ok()).toBe(true)
})
