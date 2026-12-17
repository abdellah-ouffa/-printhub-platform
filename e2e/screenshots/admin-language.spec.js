import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import {
  artworkFile,
  assertCleanedUp,
  findQuote,
  quoteFields,
  removeQuotes,
  sendQuote,
} from '../support/accounts.js'
import { expectNoHorizontalOverflow } from '../support/enquiryWorkspace.js'
import { resetProtection } from '../support/forms.js'
import { AXE_TAGS } from '../support/quoteForm.js'
import { sql } from '../support/rowLocks.js'
import { BASE_URL, logInToAdmin, staffApi, visitorApi } from '../support/staff.js'

const OUTPUT = path.resolve(
  process.env.QUOTE_SCREENSHOT_DIR ?? path.join(import.meta.dirname, '../../docs/screenshots'),
  'admin',
)
const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  narrow: { width: 375, height: 812 },
}
const LANGUAGES = ['fr', 'en', 'ar']
const SELECTION_CELLS = ['#heading-_select', '.cell-_select']
const STATES = [
  ['accepted', null, 'now()', null],
  ['queued', null, null, "now() + interval '2 days'"],
  ['retry', 'timeout', null, "now() + interval '2 days'"],
  ['held', 'notifications-disabled', null, 'now()'],
  ['blocked', 'not-allowlisted', null, 'now()'],
  ['failed', 'unconfirmed', null, 'now()'],
]

function seedStates(quoteId) {
  const rows = STATES.map(
    ([status, error, accepted, next], index) =>
      `((SELECT id FROM notification_events WHERE event_key = 'enquiry-created:${quoteId}'),
        'state-${index}@ci.printhub.test', '${status}', ${status === 'queued' ? 0 : 1},
        ${error ? `'${error}'` : 'NULL'}, ${accepted ?? 'NULL'}, ${next ?? 'now()'})`,
  )
  sql(`INSERT INTO notification_events (event_key, quote_request_id, kind, routing)
    VALUES ('enquiry-created:${quoteId}', ${quoteId}, 'quote', 'routed')
    ON CONFLICT (event_key) DO UPDATE SET routing = 'routed';
    INSERT INTO notification_deliveries
      (event_id, recipient, status, attempts, last_error, accepted_at, next_attempt_at)
    VALUES ${rows.join(',')}`)
}

async function audit(page, selector, exclude = []) {
  const builder = new AxeBuilder({ page }).include(selector).withTags(AXE_TAGS)
  for (const excluded of exclude) builder.exclude(excluded)
  const result = await builder.analyze()
  return result.violations.map((violation) => violation.id)
}

async function openAs(browser, language, viewport) {
  const context = await browser.newContext({ viewport, locale: 'fr', reducedMotion: 'reduce' })
  await context.addCookies([{ name: 'payload-lng', value: language, url: BASE_URL }])
  const page = await context.newPage()
  await logInToAdmin(page, 'sales')
  return { context, page }
}

test('admin enquiry screens in three interface languages', async ({ browser }) => {
  test.setTimeout(600_000)
  mkdirSync(OUTPUT, { recursive: true })
  resetProtection()
  const [admin, sales] = await Promise.all([staffApi('admin'), staffApi('sales')])
  const visitor = await visitorApi()
  const quote = await findQuote(
    sales,
    await sendQuote(
      visitor,
      quoteFields({
        name: 'Atelier Zellige — Bureau régional',
        dimensions: 'Bâche 300 × 200 cm',
        quantity: '1500',
        deadline: 'specific',
        preferredDate: '2027-03-15',
        message: 'Bonjour,\n\nTexte original du client : « œillets tous les 50 cm ».',
      }),
      artworkFile(2048),
    ),
  )
  const contact = await findQuote(
    sales,
    await sendQuote(
      visitor,
      quoteFields({ kind: 'contact', name: 'سارة بنعلي', locale: 'ar', message: 'مرحبا' }),
    ),
  )
  seedStates(quote.id)
  const report = {}
  try {
    for (const language of LANGUAGES) {
      for (const [label, viewport] of Object.entries(VIEWPORTS)) {
        const { context, page } = await openAs(browser, language, viewport)
        try {
          await expect(page.locator('html')).toHaveAttribute('lang', language)
          await expect(page.locator('html')).toHaveAttribute(
            'dir',
            language === 'ar' ? /^rtl$/i : /^ltr$/i,
          )
          await page.goto('/admin/collections/quote-requests')
          await expect(page.locator('.printhub-enquiry-views')).toBeVisible()
          await page.screenshot({
            path: path.join(OUTPUT, `${language}-list-${label}.png`),
            fullPage: true,
          })
          report[`${language}-list-${label}`] = await audit(
            page,
            '.collection-list',
            SELECTION_CELLS,
          )

          await page.goto(`/admin/collections/quote-requests/${quote.id}?locale=${language}`)
          const workspace = page.locator('article.printhub-enquiry')
          await expect(workspace.locator('[data-display="unconfirmed"]')).toHaveCount(1)
          await expectNoHorizontalOverflow(page)
          await page.screenshot({
            path: path.join(OUTPUT, `${language}-quote-${label}.png`),
            fullPage: true,
          })
          await workspace
            .locator('.printhub-alerts')
            .screenshot({ path: path.join(OUTPUT, `${language}-alerts-${label}.png`) })
          report[`${language}-quote-${label}`] = await audit(page, 'article.printhub-enquiry')

          if (label !== 'tablet') {
            await page.goto(`/admin/collections/quote-requests/${contact.id}`)
            await expect(workspace).toBeVisible()
            await expectNoHorizontalOverflow(page)
            await page.screenshot({
              path: path.join(OUTPUT, `${language}-contact-${label}.png`),
              fullPage: true,
            })
          }
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    writeFileSync(path.join(OUTPUT, 'axe.json'), JSON.stringify(report, null, 2))
    assertCleanedUp(await removeQuotes(admin, [quote.id, contact.id]))
  }
  for (const [view, violations] of Object.entries(report)) {
    expect(violations, view).toEqual([])
  }
})
