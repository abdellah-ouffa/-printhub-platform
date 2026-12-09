import { expect, test } from '@playwright/test'
import { resetProtection } from '../support/forms.js'

test.beforeEach(() => resetProtection())

const SECTIONS = [
  '',
  '/catalogue',
  '/catalogue/paper-bags',
  '/services',
  '/services/signage',
  '/news',
  '/news/prepare-print-files',
  '/quote',
  '/contact',
  '/account',
]

for (const locale of ['fr', 'ar', 'en']) {
  test(`every ${locale} page renders without overflow or errors @responsive`, async ({ page }) => {
    const problems = []
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
    for (const section of SECTIONS) {
      const response = await page.goto(`/${locale}${section}`)
      expect(response.status(), section).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      await expect(page.locator('h1')).toHaveCount(1)
      const widths = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ])
      expect(widths[0], `${locale}${section}`).toBeLessThanOrEqual(widths[1])
    }
    expect(problems).toEqual([])
  })
}

test('internal links on the main pages all work', async ({ page, request }) => {
  const links = new Set()
  for (const path of ['/fr', '/ar', '/en', '/fr/catalogue', '/fr/services', '/fr/news']) {
    await page.goto(path)
    for (const href of await page
      .locator('a[href^="/"]')
      .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href'))))
      links.add(href)
  }
  expect(links.size).toBeGreaterThan(50)
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200)
})

test('the root opens French, unknown pages return 404', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/fr$/)
  expect((await page.goto('/fr/inconnu')).status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'Cette page n’existe pas.' })).toBeVisible()
  expect((await page.goto('/fr/catalogue/inconnu')).status()).toBe(404)
})

test('the language switch keeps the current page', async ({ page }) => {
  await page.goto('/fr/catalogue/paper-bags')
  await page.locator('.header .lang a[lang="ar"]').click()
  await expect(page).toHaveURL(/\/ar\/catalogue\/paper-bags$/)
  await expect(page.getByRole('heading', { level: 1, name: 'أكياس ورقية' })).toBeVisible()
})

test('the gallery previews, selects, zooms and enlarges', async ({ page }) => {
  await page.goto('/fr/catalogue/paper-bags')
  const image = page.locator('.gallery__img')
  const first = await image.getAttribute('src')
  await page.locator('.thumb').nth(1).hover()
  await expect(image).not.toHaveAttribute('src', first)
  await page.mouse.move(5, 5)
  await expect(image).toHaveAttribute('src', first)
  await page.locator('.thumb').nth(1).click()
  await page.mouse.move(5, 5)
  await expect(image).not.toHaveAttribute('src', first)
  await expect(page.locator('.thumb').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.locator('.gallery__main').hover()
  await expect(page.locator('.gallery__zoom')).toHaveClass(/is-active/)
  await page.locator('.gallery__main').click()
  const viewer = page.locator('.lightbox')
  await expect(viewer.locator('.lightbox__count')).toHaveText('2 / 4')
  await page.keyboard.press('ArrowRight')
  await expect(viewer.locator('.lightbox__count')).toHaveText('3 / 4')
  await page.keyboard.press('Escape')
  await expect(viewer).not.toBeVisible()
  await expect(page.locator('.gallery__main')).toBeFocused()
  await expect(page.locator('.thumb').nth(2)).toHaveAttribute('aria-pressed', 'true')
})

test('thumbnails follow Arabic keyboard direction', async ({ page }) => {
  await page.goto('/ar/catalogue/paper-bags')
  await page.locator('.thumb').first().focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.thumb').nth(1)).toBeFocused()
})

test('the campaign carousel rotates, stops on request and moves both ways', async ({ page }) => {
  await page.goto('/fr')
  const carousel = page.locator('.campaigns')
  await carousel.scrollIntoViewIfNeeded()
  await page.mouse.move(2, 2)
  await expect(carousel).toHaveAttribute('data-running', 'true')
  await expect(carousel).toHaveAttribute('data-index', '1', { timeout: 12_000 })
  await carousel.locator('.campaigns__next').click()
  await expect(carousel).toHaveAttribute('data-index', '2')
  await expect(carousel).toHaveAttribute('data-playing', 'false')
  await carousel.locator('.campaigns__prev').click()
  await expect(carousel).toHaveAttribute('data-index', '1')
  await expect(carousel.locator('.campaign.is-active')).toHaveCount(1)
  await expect(carousel.locator('.campaign:not([inert])')).toHaveCount(1)
  await expect(carousel.locator('.campaign.is-active img')).toBeVisible()
})

const railOffset = (page) =>
  page
    .locator('.clients__track')
    .first()
    .evaluate((track) => new DOMMatrix(getComputedStyle(track).transform).m41)

test('the client rail moves, pauses for good and follows Arabic direction @responsive', async ({
  page,
}) => {
  await page.goto('/ar')
  const clients = page.locator('#clients')
  await clients.scrollIntoViewIfNeeded()
  await page.mouse.move(2, 2)
  await expect(clients).toHaveAttribute('data-state', 'playing')
  const start = await railOffset(page)
  await expect.poll(() => railOffset(page)).toBeGreaterThan(start + 8)
  for (const clone of await clients.locator('.clients__list--clone').all()) {
    await expect(clone).toHaveAttribute('inert', '')
  }
  await expect(clients.locator('.clients__viewport')).toHaveCount(3)
  await expect(clients.getByRole('listitem')).toHaveCount(24)
  await clients.locator('.clients__toggle').click()
  await page.reload()
  await expect(clients).toHaveAttribute('data-pause', /user/)
  await expect(clients.locator('.clients__preview')).toBeVisible()
})

test('reduced motion keeps the client logos static and stops rotation', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage()
  await page.goto('/fr')
  await expect(page.locator('#clients')).toHaveAttribute('data-state', 'static')
  await expect(page.locator('.campaigns')).toHaveAttribute('data-playing', 'false')
  await expect(page.locator('.clients__list')).toHaveCount(1)
})

test('the header hides while scrolling down and returns while scrolling up', async ({ page }) => {
  await page.goto('/fr')
  await expect(page.locator('html')).toHaveClass(/header-smart/)
  await page.mouse.wheel(0, 800)
  await page.waitForTimeout(300)
  await page.mouse.wheel(0, 800)
  await expect(page.locator('.header')).toHaveClass(/is-hidden/)
  await page.mouse.wheel(0, -300)
  await expect(page.locator('.header')).not.toHaveClass(/is-hidden/)
})

test('the mobile menu opens, navigates and closes @responsive', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', 'The menu button only exists on small screens.')
  await page.goto('/fr')
  await page.locator('.header__mobile button').click()
  await expect(page.locator('#site-menu')).toBeVisible()
  await page.locator('.menu__link', { hasText: 'Services' }).click()
  await expect(page).toHaveURL(/\/fr\/services$/)
  await expect(page.locator('#site-menu')).not.toBeVisible()
})

test('small screens invite a review in the page instead of floating over it @responsive', async ({
  page,
}, info) => {
  await page.goto('/fr/quote')
  const floating = page.locator('.avis-fab')
  const invitation = page.locator('.avis-invite button')
  if (info.project.name === 'desktop') {
    await expect(floating).toBeVisible()
    await expect(invitation).not.toBeVisible()
    return
  }
  await expect(floating).not.toBeVisible()
  await invitation.click()
  await expect(page.locator('dialog.avis')).toBeVisible()
  await page.locator('.avis__close').click()
  await expect(page.locator('dialog.avis')).not.toBeVisible()
  await expect(invitation).toBeFocused()
})

test('the services open, print their photo and follow the chosen project @responsive', async ({
  page,
}) => {
  await page.goto('/fr/services')
  const toggles = page.locator('.svx__toggle')
  await expect(toggles.first()).toHaveAttribute('aria-expanded', 'true')
  await toggles.nth(2).click()
  await expect(toggles.nth(2)).toHaveAttribute('aria-expanded', 'true')
  await expect(toggles.first()).toHaveAttribute('aria-expanded', 'false')
  const panel = page.locator('.svx__item').nth(2)
  await expect(panel.locator('a.svx__chip').first()).toBeVisible()
  await expect(panel.locator('.svx__more')).toHaveAttribute('href', /\/fr\/services\//)
  const photo = page.locator('.svx__stage .print img, .svx__item[data-open] .svx__photo img')
  await expect(photo.locator('visible=true').first()).toBeVisible()
  await page.locator('.svx__filter').filter({ hasText: 'Offrir' }).click()
  await expect(page.locator('.svx__item[data-muted]').first()).toBeAttached()
  await expect(page.locator('.svx__item[data-open]')).not.toHaveAttribute('data-muted', '')
})

test('pages describe themselves to search engines and social networks', async ({
  page,
  request,
}) => {
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.ok()).toBeTruthy()
  const xml = await sitemap.text()
  for (const path of ['/fr/services/signage', '/ar/catalogue', '/en/news']) {
    expect(xml).toContain(path)
  }
  expect(xml).toContain('hreflang="x-default"')

  for (const [path, types] of [
    ['/fr', ['LocalBusiness', 'WebSite']],
    ['/fr/services', ['ItemList', 'BreadcrumbList']],
    ['/fr/services/signage', ['Service', 'BreadcrumbList']],
    ['/fr/news/prepare-print-files', ['Article', 'BreadcrumbList']],
  ]) {
    await page.goto(path)
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
    const found = blocks.flatMap((block) => [JSON.parse(block)].flat()).map((data) => data['@type'])
    for (const type of types) expect(found, `${path} ${type}`).toContain(type)
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(1)
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      'content',
      'summary_large_image',
    )
    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description?.length ?? 0).toBeGreaterThan(50)
    expect(description?.length ?? 0).toBeLessThanOrEqual(160)
  }
})
