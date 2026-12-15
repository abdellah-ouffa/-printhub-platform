import path from 'node:path'
import { devices, test } from '@playwright/test'
import { resetProtection } from '../support/forms.js'

const OUTPUT = path.resolve(
  process.env.QUOTE_SCREENSHOT_DIR ??
    path.join(import.meta.dirname, '../../docs/screenshots/quote-date-quantity-ui'),
)
const shot = (name) => path.join(OUTPUT, `${name}.png`)

const LABELS = {
  fr: { specific: 'À une date précise', quantity: 'Quantité' },
  en: { specific: 'On a specific date', quantity: 'Quantity' },
  ar: { specific: 'في تاريخ محدّد', quantity: 'الكمية' },
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
}

async function frame(page, locator) {
  await locator.scrollIntoViewIfNeeded()
  await page.evaluate(() => window.scrollBy(0, -160))
  await settle(page)
}

async function capture(browser, locale, label, options) {
  resetProtection()
  const context = await browser.newContext({ ...options, locale, reducedMotion: 'reduce' })
  const page = await context.newPage()
  const text = LABELS[locale]
  const trigger = page.locator('.datefield__trigger')
  const quantity = page.getByLabel(text.quantity)
  await page.goto(`/${locale}/quote`)
  await settle(page)
  await quantity.fill('750')
  await page.getByLabel(text.specific).check()
  await frame(page, quantity)
  await page.screenshot({ path: shot(`${locale}-${label}-details`) })
  await trigger.click()
  await page.keyboard.press('ArrowRight')
  await settle(page)
  await page.screenshot({ path: shot(`${locale}-${label}-calendar-open`) })
  await page.keyboard.press('PageDown')
  await page.keyboard.press('Enter')
  await frame(page, trigger)
  await page.screenshot({ path: shot(`${locale}-${label}-date-chosen`) })
  await trigger.click()
  await settle(page)
  await page.screenshot({ path: shot(`${locale}-${label}-calendar-selected`) })
  await page.locator('.calendar__action').first().click()
  await quantity.fill('2,5')
  await page.locator('.form input[name="name"]').fill('Capture')
  await page.locator('.form input[name="contact"]').fill('capture@example.test')
  await page.locator('.form button[type="submit"]').click()
  await page.locator('.form .field__error').first().waitFor()
  await frame(page, quantity)
  await page.screenshot({ path: shot(`${locale}-${label}-error-quantity`) })
  await quantity.fill('')
  await page.locator('.form button[type="submit"]').click()
  await page.locator('.datefield .field__error').waitFor()
  await frame(page, quantity)
  await page.screenshot({ path: shot(`${locale}-${label}-error-date`) })
  await context.close()
}

test('quote date and quantity screenshots', async ({ browser }) => {
  test.setTimeout(300_000)
  const desktop = { viewport: { width: 1440, height: 900 } }
  const mobile = { ...devices['iPhone 14'] }
  delete mobile.defaultBrowserType
  for (const locale of ['fr', 'ar', 'en']) {
    await capture(browser, locale, 'desktop', desktop)
    await capture(browser, locale, 'mobile', mobile)
  }
})
