import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { catalogue } from '../support/quoteSpecifications.js'
import { sql } from '../support/rowLocks.js'
import { staffApi, uniqueName } from '../support/staff.js'

test.beforeEach(() => resetProtection())

const LABELS = {
  fr: { project: 'Type de projet', product: 'Produit du catalogue', none: 'Aucun produit précis' },
  en: { project: 'Project type', product: 'Catalogue product', none: 'No specific product' },
  ar: { project: 'نوع المشروع', product: 'منتج من الكتالوج', none: 'بدون منتج محدّد' },
}

const projects = (page, locale = 'fr') =>
  page.getByRole('group', { name: LABELS[locale].project, exact: true })
const products = (page, locale = 'fr') =>
  page.getByRole('group', { name: LABELS[locale].product, exact: true })
const announcement = (page) => page.locator('form.form > [role="status"]').first()

async function titleOf(admin, collection, id, locale = 'fr') {
  const response = await admin.get(`/api/${collection}/${id}?locale=${locale}&depth=0`)
  return (await response.json()).title
}

async function firstVisual(admin, category) {
  const response = await admin.get(`/api/categories/${category}?depth=0`)
  const [first] = (await response.json()).gallery
  return typeof first.image === 'object' ? first.image.id : first.image
}

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
}

async function sendAndFind(page, name) {
  await page.locator('.form input[name="name"]').fill(name)
  await page.locator('.form input[name="contact"]').fill('selection@example.test')
  await page.locator('.form button[type="submit"]').click()
  await expect(page.locator('.form--sent')).toBeVisible()
  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]
  return Number(sql(`SELECT id FROM quote_requests WHERE reference = '${reference}'`))
}

const stored = (id) =>
  sql(
    `SELECT coalesce(service_id::text, 'NULL') || '|' || coalesce(category_id::text, 'NULL') || '|' || coalesce(image_id::text, 'NULL') FROM quote_requests WHERE id = ${id}`,
  )

test('no project type is chosen for the visitor, and “not sure yet” is sent as none @responsive', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  await page.goto('/fr/quote')
  const group = projects(page)
  await expect(group.getByRole('radio')).not.toHaveCount(0)
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(0)
  await expect(products(page).getByRole('radio', { name: LABELS.fr.none })).toBeChecked()
  expect(await noHorizontalOverflow(page)).toBe(true)

  const unsure = group.getByRole('radio', { name: 'Je ne sais pas encore / Autre' })
  await expect(unsure).toHaveAccessibleDescription('Décrivez votre idée, l’atelier vous oriente.')
  await unsure.check()
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(1)
  const id = await sendAndFind(page, uniqueName('Client indécis'))
  try {
    expect(stored(id)).toBe('NULL|NULL|NULL')
  } finally {
    assertCleanedUp(await removeQuotes(admin, [id]))
  }
})

test('a public service link preselects its project type, and unknown links preselect nothing', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  const { category, service, other } = await catalogue(admin)
  const serviceTitle = await titleOf(admin, 'services', service)
  const slug = (await (await admin.get(`/api/services/${service}?locale=fr&depth=0`)).json()).slug
  const elsewhere = (
    await (
      await admin.get(`/api/categories?where[service][equals]=${other}&locale=fr&depth=0&limit=50`)
    ).json()
  ).docs

  await page.goto(`/fr/services/${slug}`)
  await page.getByRole('main').getByRole('link', { name: 'Demander un devis', exact: true }).click()
  await page.waitForURL(new RegExp(`/fr/quote\\?service=${service}$`))
  await expect(projects(page).getByRole('radio', { name: serviceTitle })).toBeChecked()
  await expect(products(page).getByRole('radio', { name: category.title })).not.toBeChecked()
  for (const entry of elsewhere) {
    await expect(products(page).getByRole('radio', { name: entry.title })).toHaveCount(0)
  }

  await page.goto('/fr/quote?service=99999999')
  await expect(projects(page).getByRole('radio', { checked: true })).toHaveCount(0)

  await page.goto(`/fr/quote?category=${category.id}&image=99999999`)
  await expect(products(page).getByRole('radio', { name: category.title })).toBeChecked()
  await expect(projects(page).getByRole('radio', { name: serviceTitle })).toBeChecked()
  await expect(page.locator('.picked')).toHaveCount(0)
  await expect(page.locator('input[name="image"]')).toHaveValue('')
})

test('changing project type clears an incompatible product and visual, and says so', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  const { category, service, other } = await catalogue(admin)
  const [serviceTitle, otherTitle, image] = await Promise.all([
    titleOf(admin, 'services', service),
    titleOf(admin, 'services', other),
    firstVisual(admin, category.id),
  ])
  await page.goto(`/fr/quote?category=${category.id}&image=${image}`)
  const product = products(page).getByRole('radio', { name: category.title })
  await expect(product).toBeChecked()
  const cards = products(page).locator('label.pick:not(.pick--plain)')
  expect(await cards.count()).toBeGreaterThan(1)
  const [first, second, group] = await Promise.all([
    cards.nth(0).boundingBox(),
    cards.nth(1).boundingBox(),
    products(page).boundingBox(),
  ])
  expect(second.y).toBe(first.y)
  expect(first.width).toBeLessThan(group.width / 2)
  await expect(page.locator('.picked img')).toHaveAttribute('src', /\S/)
  await expect(page.locator('input[name="image"]')).toHaveValue(String(image))

  await projects(page).getByRole('radio', { name: otherTitle }).check()
  await expect(product).toHaveCount(0)
  await expect(page.locator('.picked')).toHaveCount(0)
  await expect(page.locator('input[name="image"]')).toHaveValue('')
  await expect(announcement(page)).toHaveText(
    `Produit retiré : ${category.title} ne correspond pas à ${otherTitle}.`,
  )

  await projects(page).getByRole('radio', { name: serviceTitle }).check()
  await expect(product).not.toBeChecked()
  await product.check()
  await expect(projects(page).getByRole('radio', { name: serviceTitle })).toBeChecked()
  await expect(page.locator('.picked')).toHaveCount(0)
  const id = await sendAndFind(page, uniqueName('Client produit'))
  try {
    expect(stored(id)).toBe(`${service}|${category.id}|NULL`)
  } finally {
    assertCleanedUp(await removeQuotes(admin, [id]))
  }
})

test('a chosen visual can be removed while the product stays selected', async ({ page }) => {
  const admin = await staffApi('admin')
  const { category, service } = await catalogue(admin)
  const image = await firstVisual(admin, category.id)
  await page.goto(`/fr/quote?category=${category.id}&image=${image}`)
  await page.getByRole('button', { name: 'Retirer ce visuel' }).click()
  await expect(page.locator('.picked')).toHaveCount(0)
  await expect(page.locator('input[name="image"]')).toHaveValue('')
  await expect(products(page).getByRole('radio', { name: category.title })).toBeFocused()
  await expect(products(page).getByRole('radio', { name: category.title })).toBeChecked()
  await expect(announcement(page)).toHaveText('Visuel retiré.')
  const id = await sendAndFind(page, uniqueName('Client sans visuel'))
  try {
    expect(stored(id)).toBe(`${service}|${category.id}|NULL`)
  } finally {
    assertCleanedUp(await removeQuotes(admin, [id]))
  }
})

test('project types without images or products, and products without images, stay clear', async ({
  page,
}) => {
  const [admin, editor] = await Promise.all([staffApi('admin'), staffApi('editor')])
  const publish = async (collection, data) => {
    const response = await editor.post(`/api/${collection}?locale=fr`, {
      data: { summary: 'Essai', visibility: 'visible', _status: 'published', ...data },
    })
    expect(response.status()).toBe(201)
    return (await response.json()).doc.id
  }
  const bare = uniqueName('Projet sans visuel')
  const lonely = uniqueName('Projet sans produit')
  const plain = uniqueName('Produit sans visuel')
  const bareId = await publish('services', { title: bare })
  const lonelyId = await publish('services', { title: lonely })
  const plainId = await publish('categories', { title: plain, service: bareId })
  try {
    await page.goto('/fr/quote')
    const bareCard = projects(page).locator('label.pick', { hasText: bare })
    await expect(bareCard.locator('.pick__media')).toBeVisible()
    await expect(bareCard.locator('img')).toHaveCount(0)
    await projects(page).getByRole('radio', { name: bare }).check()
    const plainCard = products(page).locator('label.pick', { hasText: plain })
    await expect(plainCard.locator('.pick__media')).toBeVisible()
    await expect(plainCard.locator('img')).toHaveCount(0)
    await products(page).getByRole('radio', { name: plain }).check()

    await projects(page).getByRole('radio', { name: lonely }).check()
    await expect(products(page).getByRole('radio')).toHaveCount(0)
    await expect(products(page).locator('.picker__empty')).toHaveText(
      'Pas de produit du catalogue pour ce type de projet : décrivez-le dans votre message.',
    )
    await expect(page.locator('input[name="category"]')).toHaveValue('')
    await expect(announcement(page)).toHaveText(
      `Produit retiré : ${plain} ne correspond pas à ${lonely}.`,
    )
  } finally {
    expect((await admin.delete(`/api/categories/${plainId}`)).ok()).toBe(true)
    for (const id of [bareId, lonelyId]) {
      expect((await admin.delete(`/api/services/${id}`)).ok()).toBe(true)
    }
  }
})

test('project and product cards follow the keyboard in Arabic @responsive', async ({ page }) => {
  const admin = await staffApi('admin')
  const { category, service } = await catalogue(admin)
  const productTitle = await titleOf(admin, 'categories', category.id, 'ar')
  await page.goto('/ar/quote')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const group = projects(page, 'ar')
  const radios = group.getByRole('radio')
  await radios.first().focus()
  await page.keyboard.press('Space')
  await expect(radios.first()).toBeChecked()
  await page.keyboard.press('ArrowDown')
  await expect(radios.nth(1)).toBeFocused()
  await expect(radios.nth(1)).toBeChecked()
  await expect(radios.first()).not.toBeChecked()

  const card = group.locator('label.pick').nth(1)
  await expect(card.locator('.pick__mark svg')).toBeVisible()
  await expect(card).toHaveCSS('outline-style', 'solid')
  const [cardBox, markBox] = await Promise.all([
    card.boundingBox(),
    card.locator('.pick__mark').boundingBox(),
  ])
  expect(markBox.x + markBox.width / 2).toBeLessThan(cardBox.x + cardBox.width / 2)

  const toggle = group.locator('.picker__more')
  if (await toggle.isVisible()) {
    await expect(toggle).toHaveAccessibleName(/^عرض \d+ أنواع أخرى من المشاريع$/)
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(toggle).toHaveAccessibleName('عرض أنواع أقل من المشاريع')
    await expect(toggle).toBeFocused()
  }
  const withProducts = group.locator(`input[value="${service}"]`)
  await withProducts.focus()
  await page.keyboard.press('Space')
  await expect(withProducts).toBeChecked()
  await page.keyboard.press('Tab')
  if (await toggle.isVisible()) {
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Tab')
  }
  const choices = products(page, 'ar').getByRole('radio')
  await expect(choices.first()).toHaveAccessibleName(LABELS.ar.none)
  await expect(choices.first()).toBeFocused()
  await expect(choices.first()).toBeChecked()
  const product = products(page, 'ar').getByRole('radio', { name: productTitle, exact: true })
  for (let step = 0; step < 20 && !(await product.isChecked()); step += 1) {
    await page.keyboard.press('ArrowDown')
  }
  await expect(product).toBeFocused()
  await expect(product).toBeChecked()
  await expect(withProducts).toBeChecked()
  expect(await noHorizontalOverflow(page)).toBe(true)
})

test('the selection cards fit a 320 pixel screen in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  for (const locale of ['fr', 'en', 'ar']) {
    await page.goto(`/${locale}/quote`)
    await expect(projects(page, locale)).toBeVisible()
    expect(await noHorizontalOverflow(page), locale).toBe(true)
    const widths = await page
      .locator('.picker .pick')
      .evaluateAll((cards) => cards.map((card) => card.scrollWidth - card.clientWidth))
    expect(Math.max(...widths), locale).toBeLessThanOrEqual(0)
  }
})

test('the selection controls pass the automated accessibility rules', async ({ page }) => {
  const admin = await staffApi('admin')
  const { category } = await catalogue(admin)
  const image = await firstVisual(admin, category.id)
  for (const locale of ['fr', 'en', 'ar']) {
    await page.goto(`/${locale}/quote?category=${category.id}&image=${image}`)
    await expect(page.locator('.picked')).toBeVisible()
    const results = await new AxeBuilder({ page })
      .include('.picker')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(
      results.violations.map(({ id, nodes }) => `${id}: ${nodes.length}`),
      locale,
    ).toEqual([])
  }
})
