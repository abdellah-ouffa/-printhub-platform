import path from 'node:path'
import { devices, test } from '@playwright/test'
import { resetProtection } from '../support/forms.js'
import { catalogue } from '../support/quoteSpecifications.js'
import { staffApi } from '../support/staff.js'

const OUTPUT = path.resolve(
  process.env.QUOTE_SCREENSHOT_DIR ??
    path.join(import.meta.dirname, '../../docs/screenshots/quote-project-product-ui'),
)
const shot = (name) => path.join(OUTPUT, `${name}.png`)

const LABELS = {
  fr: { project: 'Type de projet', product: 'Produit du catalogue' },
  en: { project: 'Project type', product: 'Catalogue product' },
  ar: { project: 'نوع المشروع', product: 'منتج من الكتالوج' },
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
}

async function frame(page, locator) {
  await locator.evaluate((element) => element.scrollIntoView({ block: 'start' }))
  await page.evaluate(() => window.scrollBy(0, -140))
  await settle(page)
}

async function capture(browser, locale, label, options, selection) {
  resetProtection()
  const context = await browser.newContext({ ...options, locale, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const projects = page.getByRole('group', { name: LABELS[locale].project, exact: true })
  const products = page.getByRole('group', { name: LABELS[locale].product, exact: true })
  await page.goto(`/${locale}/quote`)
  await frame(page, projects)
  await page.screenshot({ path: shot(`${locale}-${label}-project-default`) })
  const more = projects.locator('.picker__more')
  if (await more.isVisible()) await more.click()
  await projects.locator(`input[value="${selection.service}"]`).focus()
  await page.keyboard.press('Space')
  await frame(page, products)
  await page.screenshot({ path: shot(`${locale}-${label}-product-filtered`) })
  await page.goto(`/${locale}/quote?category=${selection.category}&image=${selection.image}`)
  await frame(page, products)
  await page.screenshot({ path: shot(`${locale}-${label}-visual-picked`) })
  await projects.locator(`input[value="${selection.other}"]`).check()
  await frame(page, products)
  await page.screenshot({ path: shot(`${locale}-${label}-product-cleared`) })
  await context.close()
}

test('quote project and product screenshots', async ({ browser }) => {
  test.setTimeout(300_000)
  const admin = await staffApi('admin')
  const { category, service, other } = await catalogue(admin)
  const [first] = (await (await admin.get(`/api/categories/${category.id}?depth=0`)).json()).gallery
  const image = typeof first.image === 'object' ? first.image.id : first.image
  const selection = { service, other, category: category.id, image }
  const desktop = { viewport: { width: 1440, height: 900 } }
  const mobile = { ...devices['iPhone 14'] }
  delete mobile.defaultBrowserType
  const small = { ...mobile, viewport: { width: 320, height: 720 } }
  for (const locale of ['fr', 'ar', 'en']) {
    await capture(browser, locale, 'desktop', desktop, selection)
    await capture(browser, locale, 'mobile', mobile, selection)
    await capture(browser, locale, 'small', small, selection)
  }
})
