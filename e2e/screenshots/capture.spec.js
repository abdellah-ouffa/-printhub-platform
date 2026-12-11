import path from 'node:path'
import { devices, test } from '@playwright/test'
import { logInToAdmin, staffApi, visitorApi } from '../support/staff.js'

const OUTPUT = path.resolve(import.meta.dirname, '../../docs/screenshots')
const shot = (name) => path.join(OUTPUT, `${name}.png`)

const WEBSITE = {
  home: '',
  catalogue: '/catalogue',
  category: '/catalogue/paper-bags',
  service: '/services/signage',
  news: '/news',
  quote: '/quote',
  contact: '/contact',
}

async function loadWholePage(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    window.scrollTo(0, 0)
  })
  await page.waitForTimeout(2500)
}

async function captureWebsite(browser, label, options, pages, locale) {
  const page = await (await browser.newContext(options)).newPage()
  for (const name of pages) {
    await page.goto(`/${locale}${WEBSITE[name]}`)
    await loadWholePage(page)
    await page.screenshot({ path: shot(`site-${label}-${locale}-${name}`), fullPage: true })
  }
  await page.context().close()
}

test('website screenshots', async ({ browser }) => {
  test.setTimeout(400_000)
  const desktop = { viewport: { width: 1440, height: 900 } }
  const phone = { ...devices['iPhone 14'], deviceScaleFactor: 2 }
  await captureWebsite(browser, 'desktop', desktop, Object.keys(WEBSITE), 'fr')
  await captureWebsite(browser, 'desktop', desktop, ['home', 'category'], 'ar')
  await captureWebsite(browser, 'desktop', desktop, ['home'], 'en')
  await captureWebsite(browser, 'phone', phone, ['home', 'category', 'quote'], 'fr')
  await captureWebsite(browser, 'phone', phone, ['home'], 'ar')
})

test('admin screenshots', async ({ page }) => {
  test.setTimeout(400_000)
  const visitor = await visitorApi()
  await visitor.post('/forms/quote', {
    multipart: {
      kind: 'contact',
      submissionKey: crypto.randomUUID(),
      locale: 'fr',
      name: 'Exemple de demande',
      contact: 'exemple@example.test',
      message: 'Demande fictive créée pour la capture.',
    },
  })
  const admin = await staffApi('admin')
  const query = 'where[name][equals]=Exemple de demande'
  const [quote] = (await (await admin.get(`/api/quote-requests?${query}`)).json()).docs
  const [category] = (await (await admin.get('/api/categories?limit=1&locale=fr')).json()).docs
  const [campaign] = (await (await admin.get('/api/campaigns?limit=1&locale=fr')).json()).docs
  await logInToAdmin(page, 'admin')
  const screens = {
    dashboard: '/admin',
    categories: '/admin/collections/categories',
    category: `/admin/collections/categories/${category.id}`,
    campaign: `/admin/collections/campaigns/${campaign.id}`,
    clients: '/admin/collections/client-references',
    media: '/admin/collections/media',
    homepage: '/admin/globals/homepage',
    quote: `/admin/collections/quote-requests/${quote.id}`,
  }
  for (const [name, address] of Object.entries(screens)) {
    await page.goto(`${address}?locale=fr`)
    await page.waitForTimeout(3500)
    await page.screenshot({ path: shot(`admin-${name}`) })
  }
  await admin.delete(`/api/quote-requests/${quote.id}`)
})
