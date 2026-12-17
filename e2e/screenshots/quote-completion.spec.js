import path from 'node:path'
import { devices, test } from '@playwright/test'
import { removeQuotes } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { createPdf } from '../support/pdf.js'
import { sql } from '../support/rowLocks.js'
import { staffApi } from '../support/staff.js'

const OUTPUT = path.resolve(
  process.env.QUOTE_SCREENSHOT_DIR ??
    path.join(import.meta.dirname, '../../docs/screenshots/quote-form-completion'),
)
const shot = (name) => path.join(OUTPUT, `${name}.png`)
const HIDE_HEADER = '.header { visibility: hidden; }'

const FILES = [
  { name: 'plan-facade.pdf', mimeType: 'application/pdf', buffer: createPdf(180_000) },
  { name: 'logo-vectoriel.pdf', mimeType: 'application/pdf', buffer: createPdf(2_000) },
  { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes') },
]

async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
}

async function element(page, locator, name) {
  await settle(page)
  await locator.screenshot({ path: shot(name), style: HIDE_HEADER })
}

async function capture(browser, locale, label, options, created) {
  resetProtection()
  const context = await browser.newContext({ ...options, locale, reducedMotion: 'reduce' })
  const page = await context.newPage()
  await page.goto(`/${locale}/quote`)
  const form = page.locator('#quote .form')
  await element(page, form, `${locale}-${label}-form`)
  const projects = page.locator('.picker--project')
  const more = projects.locator('.picker__more')
  if (await more.isVisible()) {
    await element(page, projects, `${locale}-${label}-services-folded`)
    await more.click()
    await element(page, projects, `${locale}-${label}-services-expanded`)
  }
  await page.locator('.form input[type="file"]').setInputFiles(FILES)
  await page.locator('.form input[name="quantity"]').fill('2,5')
  await page.locator('.form button[type="submit"]').click()
  await page.locator('.form .errors').waitFor()
  await element(page, page.locator('.form .errors'), `${locale}-${label}-error-summary`)
  await element(page, page.locator('.form .attach'), `${locale}-${label}-attachments`)
  await element(
    page,
    page.locator('.form .form__section').nth(2),
    `${locale}-${label}-contact-section-errors`,
  )
  await page.locator('.form input[name="quantity"]').fill('250')
  await page.locator('.form input[name="name"]').fill('Capture')
  await page.locator('.form input[name="contact"]').fill('capture@example.test')
  await page.locator('.form button[type="submit"]').click()
  const sent = page.locator('.form--sent')
  await sent.waitFor()
  await element(page, sent, `${locale}-${label}-success`)
  const reference = /PH-\d{4}-\w{8}/.exec(await sent.innerText())[0]
  created.push(Number(sql(`SELECT id FROM quote_requests WHERE reference = '${reference}'`)))
  await context.close()
}

test('quote form completion screenshots', async ({ browser }) => {
  test.setTimeout(300_000)
  const admin = await staffApi('admin')
  const desktop = { viewport: { width: 1440, height: 900 } }
  const mobile = { ...devices['iPhone 14'] }
  delete mobile.defaultBrowserType
  const created = []
  try {
    for (const locale of ['fr', 'ar', 'en']) {
      await capture(browser, locale, 'desktop', desktop, created)
      await capture(browser, locale, 'mobile', mobile, created)
    }
  } finally {
    await removeQuotes(admin, created)
  }
})
