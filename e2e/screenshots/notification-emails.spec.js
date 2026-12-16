import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { quoteFields, sendQuote } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { configureAlerts, fullMessage, mailpit, messagesAbout } from '../support/mailpit.js'
import { AXE_TAGS } from '../support/quoteForm.js'
import { ALLOWED_ALERT_RECIPIENTS, staffApi, visitorApi } from '../support/staff.js'

const OUTPUT = path.resolve(
  process.env.QUOTE_SCREENSHOT_DIR ?? path.join(import.meta.dirname, '../../docs/screenshots'),
  'emails',
)
const [RECIPIENT] = ALLOWED_ALERT_RECIPIENTS
const VIEWPORTS = {
  desktop: { width: 1280, height: 900 },
  mobile: { width: 375, height: 812 },
}
const LONG_NAME =
  'Association culturelle et sportive des jeunes artisans de la médina — Bureau régional'

async function capture(browser, html, name, { dark = false, blockImages = false } = {}) {
  const results = {}
  for (const [label, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({
      viewport,
      colorScheme: dark ? 'dark' : 'light',
      reducedMotion: 'reduce',
    })
    if (blockImages) await context.route('**/*.png', (route) => route.abort())
    const page = await context.newPage()
    await page.setContent(html, { waitUntil: 'load' })
    await page.screenshot({ path: path.join(OUTPUT, `${name}-${label}.png`), fullPage: true })
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(width, `${name} ${label} has no horizontal scrolling`).toBeLessThanOrEqual(
      viewport.width,
    )
    if (!dark && !blockImages) {
      const audit = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()
      results[label] = audit.violations.map((violation) => violation.id)
    }
    await context.close()
  }
  return results
}

test('notification email previews', async ({ browser }) => {
  test.setTimeout(300_000)
  mkdirSync(OUTPUT, { recursive: true })
  const admin = await staffApi('admin')
  const catcher = await mailpit()
  const report = {}
  try {
    for (const locale of ['fr', 'ar', 'en']) {
      resetProtection()
      await configureAlerts(admin, {
        enabled: true,
        locale,
        quoteRecipients: RECIPIENT,
        contactRecipients: RECIPIENT,
      })
      const reference = await sendQuote(
        await visitorApi(),
        quoteFields({
          name: LONG_NAME,
          quantity: '1500',
          dimensions: 'Bâche 300 × 200 cm, œillets tous les 50 cm, impression recto seul',
          deadline: 'specific',
          preferredDate: '2027-03-15',
        }),
      )
      await expect
        .poll(async () => (await messagesAbout(catcher, reference)).length, { timeout: 60_000 })
        .toBe(1)
      const [summary] = await messagesAbout(catcher, reference)
      const { message, raw } = await fullMessage(catcher, summary.ID)
      writeFileSync(path.join(OUTPUT, `${locale}-quote.eml`), raw)
      writeFileSync(path.join(OUTPUT, `${locale}-quote.txt`), message.Text)
      const check = await catcher.get(`/api/v1/message/${summary.ID}/html-check`)
      if (check.ok()) {
        writeFileSync(path.join(OUTPUT, `${locale}-html-check.json`), await check.text())
      }
      report[locale] = await capture(browser, message.HTML, `${locale}-quote`)
      await capture(browser, message.HTML, `${locale}-quote-dark`, { dark: true })
      await capture(browser, message.HTML, `${locale}-quote-images-blocked`, { blockImages: true })
    }
    resetProtection()
    await configureAlerts(admin, { locale: 'fr' })
    const contact = await sendQuote(
      await visitorApi(),
      quoteFields({ kind: 'contact', name: 'Contact court' }),
    )
    await expect
      .poll(async () => (await messagesAbout(catcher, contact)).length, { timeout: 60_000 })
      .toBe(1)
    const [summary] = await messagesAbout(catcher, contact)
    const { message } = await fullMessage(catcher, summary.ID)
    report.contact = await capture(browser, message.HTML, 'fr-contact')
  } finally {
    await configureAlerts(admin, { enabled: false, quoteRecipients: '', contactRecipients: '' })
    writeFileSync(path.join(OUTPUT, 'axe.json'), JSON.stringify(report, null, 2))
  }
  for (const [name, views] of Object.entries(report)) {
    for (const [view, violations] of Object.entries(views)) {
      expect(violations, `${name} ${view}`).toEqual([])
    }
  }
})
