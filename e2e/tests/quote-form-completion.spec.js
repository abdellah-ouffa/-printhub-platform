import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import {
  TEXT,
  pdf,
  projects,
  fileInput,
  fileNames,
  isPhone,
  noHorizontalOverflow,
  axeViolations,
} from '../support/quoteForm.js'
import { catalogue } from '../support/quoteSpecifications.js'
import { sql } from '../support/rowLocks.js'
import { staffApi, uniqueName } from '../support/staff.js'

test.beforeEach(() => resetProtection())

test('the quote form reads as three titled sections', async ({ page }) => {
  for (const locale of ['fr', 'en', 'ar']) {
    await page.goto(`/${locale}/quote`)
    const titles = page.locator('.form .form__section h4')
    await expect(titles, locale).toHaveText(TEXT[locale].sections)
    for (const title of TEXT[locale].sections) {
      await expect(page.getByRole('group', { name: title, exact: true }), locale).toBeVisible()
    }
  }
})

test('project types fold on phones, keep the chosen one and work with the keyboard @responsive', async ({
  page,
}) => {
  await page.goto('/fr/quote')
  const group = projects(page)
  const cards = group.locator('label.pick:visible')
  const more = group.getByRole('button', { name: TEXT.fr.more })
  const all = await group.locator('label.pick').count()
  if (!isPhone(page)) {
    await expect(more).toBeHidden()
    await expect(cards).toHaveCount(all)
    return
  }
  const values = await group
    .locator('input[name="service"]')
    .evaluateAll((inputs) => inputs.map((input) => input.value).filter(Boolean))
  expect(values.length).toBeGreaterThan(4)
  await expect(cards).toHaveCount(4)
  await expect(group.getByRole('radio', { name: 'Je ne sais pas encore / Autre' })).toBeVisible()
  await expect(more).toHaveAttribute('aria-expanded', 'false')
  await expect(more).toHaveText(`Voir ${all - 4} autres types de projet`)

  const third = group.getByRole('radio').nth(2)
  await third.focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await expect(group.getByRole('radio', { name: 'Je ne sais pas encore / Autre' })).toBeChecked()

  await more.focus()
  await page.keyboard.press('Enter')
  const fewer = group.getByRole('button', { name: TEXT.fr.fewer })
  await expect(fewer).toBeFocused()
  await expect(fewer).toHaveAttribute('aria-expanded', 'true')
  await expect(cards).toHaveCount(all)
  await page.keyboard.press('Space')
  await expect(more).toBeFocused()
  await expect(cards).toHaveCount(4)
  expect(await noHorizontalOverflow(page)).toBe(true)

  const last = values.at(-1)
  await page.goto(`/fr/quote?service=${last}`)
  await expect(group.locator(`input[value="${last}"]`)).toBeChecked()
  await expect(group.locator(`label.pick:has(input[value="${last}"])`)).toBeVisible()
  await expect(cards).toHaveCount(5)
  await expect(more).toHaveText(`Voir ${all - 5} autres types de projet`)
})

test('folding respects reduced motion on phones', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/en/quote')
  await projects(page, 'en').getByRole('button', { name: TEXT.en.more }).click()
  const extra = page.locator('.picker--project .pick--extra').first()
  await expect(extra).toBeVisible()
  await expect(extra).toHaveCSS('animation-name', 'none')
  await fileInput(page).setInputFiles(pdf('plan.pdf', 0))
  await expect(page.locator('.form .file').first()).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await projects(page, 'en').getByRole('button', { name: TEXT.en.more }).click()
  await expect(page.locator('.picker--project .pick--extra').first()).toHaveCSS(
    'animation-name',
    'pick-in',
  )
})

test('the complete form fits narrow and zoomed screens in every language', async ({ page }) => {
  for (const width of [320, 640]) {
    await page.setViewportSize({ width, height: 800 })
    for (const locale of ['fr', 'en', 'ar']) {
      await page.goto(`/${locale}/quote`)
      await fileInput(page).setInputFiles(
        pdf('un-nom-de-fichier-particulierement-long-pour-tester.pdf', 0),
      )
      await page.locator('.form button[type="submit"]').click()
      await expect(page.getByRole('group', { name: TEXT[locale].summary })).toBeFocused()
      expect(await noHorizontalOverflow(page), `${locale} ${width}`).toBe(true)
      const overflowing = await page
        .locator('.form .file, .form .errors, .form .form__section-head')
        .evaluateAll((nodes) => nodes.filter((node) => node.scrollWidth > node.clientWidth).length)
      expect(overflowing, `${locale} ${width}`).toBe(0)
    }
  }
})

test('the complete quote form passes the automated accessibility rules in each state', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  const { category } = await catalogue(admin)
  const created = []
  try {
    for (const locale of ['fr', 'en', 'ar']) {
      await page.goto(`/${locale}/quote?category=${category.id}`)
      expect(await axeViolations(page), `${locale} initial`).toEqual([])

      await fileInput(page).setInputFiles([
        pdf('plan.pdf', 0),
        { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes') },
      ])
      await page.locator('.form input[name="quantity"]').fill('1,5')
      await page.locator('.form button[type="submit"]').click()
      await expect(page.getByRole('group', { name: TEXT[locale].summary })).toBeFocused()
      expect(await axeViolations(page), `${locale} errors`).toEqual([])

      await page.locator('.form input[name="quantity"]').fill('15')
      await page.locator('.form input[name="name"]').fill(uniqueName('Client axe'))
      await page.locator('.form input[name="contact"]').fill('axe@example.test')
      await page.locator('.form button[type="submit"]').click()
      await expect(page.getByRole('heading', { name: TEXT[locale].sent })).toBeFocused()
      expect(await axeViolations(page), `${locale} sent`).toEqual([])
      const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]
      created.push(Number(sql(`SELECT id FROM quote_requests WHERE reference = '${reference}'`)))
    }
  } finally {
    assertCleanedUp(await removeQuotes(admin, created))
  }
})

test('interacting with the form makes no extra requests and causes no layout shift', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__shift = 0
    window.__slowest = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__shift += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__slowest = Math.max(window.__slowest, entry.duration)
      }
    }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
  })
  const admin = await staffApi('admin')
  const { service } = await catalogue(admin)
  await page.goto('/fr/quote')
  await expect(page.locator('.form button[type="submit"]')).toBeEnabled()
  const requests = []
  page.on('request', (request) => {
    const address = new URL(request.url())
    if (['image', 'font'].includes(request.resourceType())) return
    if (address.searchParams.has('_rsc')) return
    requests.push(address.pathname)
  })
  const group = projects(page)
  await group.locator(`input[value="${service}"]`).check()
  await page.locator('.picker--product input[name="category"]').nth(1).check()
  await page.locator('.form input[name="quantity"]').fill('500')
  await page.getByLabel('Sous 2 semaines').check()
  await fileInput(page).setInputFiles([pdf('a.pdf', 0), pdf('b.pdf', 10)])
  await page.getByRole('button', { name: 'Retirer a.pdf' }).click()
  await expect(fileNames(page)).toHaveText(['b.pdf'])
  expect(requests.filter((path) => path !== '/forms/token')).toEqual([])
  expect(requests.filter((path) => path === '/forms/token').length).toBeLessThanOrEqual(1)
  const { shift, slowest } = await page.evaluate(() => ({
    shift: window.__shift,
    slowest: window.__slowest,
  }))
  console.log(`quote form layout shift ${shift.toFixed(4)}, slowest interaction ${slowest} ms`)
  expect(shift).toBeLessThan(0.1)
})
