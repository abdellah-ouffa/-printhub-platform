import { expect, test } from '@playwright/test'
import { logInToAdmin, staffApi } from '../support/staff.js'
import { resetProtection } from '../support/forms.js'

test.beforeEach(() => resetProtection())

const SETTINGS_PATH = '/api/globals/business-settings?locale=fr&depth=0'
const NETWORKS = [
  { network: 'facebook', name: 'Facebook', url: 'https://www.facebook.com/' },
  { network: 'instagram', name: 'Instagram', url: 'https://www.instagram.com/' },
  { network: 'youtube', name: 'YouTube', url: 'https://www.youtube.com/' },
]
const EDITED_URL = 'https://www.facebook.com/printhub-essai'
let editor
let originalLinks

const saveLinks = async (socialLinks) => {
  const response = await editor.post(SETTINGS_PATH, { data: { socialLinks } })
  expect(response.ok()).toBe(true)
}

async function saveInAdmin(page) {
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      new URL(response.url()).pathname === '/api/globals/business-settings',
  )
  await page.locator('#action-save').click()
  expect((await saved).ok()).toBe(true)
}

test.beforeEach(async () => {
  editor = await staffApi('editor')
  originalLinks = (await (await editor.get(SETTINGS_PATH)).json()).socialLinks
  await saveLinks(NETWORKS.map(({ network, url }) => ({ network, url })))
})

test.afterEach(async () => {
  if (originalLinks) await saveLinks(originalLinks)
})

for (const [locale, heading] of [
  ['fr', 'Suivez-nous'],
  ['ar', 'تابعونا'],
]) {
  test(`social links show in ${locale} with icons and names @responsive`, async ({
    page,
  }, info) => {
    await page.goto(`/${locale}`)
    const section = page.locator('.community__social')
    await section.scrollIntoViewIfNeeded()
    await expect(section.getByRole('heading', { name: heading })).toBeVisible()
    for (const { name, url } of NETWORKS) {
      const link = section.getByRole('link', { name, exact: true })
      await expect(link).toHaveAttribute('href', url)
      await expect(link).toHaveText(name)
      await expect(link.locator('svg')).toBeVisible()
    }
    await section.screenshot({ path: info.outputPath('section.png') })
    if (info.project.name === 'desktop') return
    await page.locator('.header').evaluate(() => window.scrollTo(0, 0))
    await page.locator('.header__mobile button').click()
    for (const { name, url } of NETWORKS) {
      const link = page.locator('#site-menu').getByRole('link', { name, exact: true })
      await link.scrollIntoViewIfNeeded()
      await expect(link).toHaveAttribute('href', url)
      await expect(link.locator('svg')).toBeVisible()
    }
    await page.screenshot({ path: info.outputPath('menu.png') })
  })
}

test('editing and removing a link in the admin changes the website', async ({ page, browser }) => {
  test.setTimeout(240_000)
  const visitor = await (await browser.newContext()).newPage()
  const links = visitor.locator('.community__social .social__link')
  const menuLinks = visitor.locator('#site-menu .menu__social-link')
  await visitor.goto('/fr')
  await expect(links.first()).toHaveAttribute('href', NETWORKS[0].url)

  await logInToAdmin(page, 'editor')
  await page.goto('/admin/globals/business-settings?locale=fr')
  await page.locator('#field-socialLinks__0__url').fill(EDITED_URL)
  await saveInAdmin(page)
  await visitor.goto('/fr')
  await expect(links.first()).toHaveAttribute('href', EDITED_URL)
  await expect(menuLinks.first()).toHaveAttribute('href', EDITED_URL)

  await page.reload()
  await page.locator('#socialLinks-row-0 .array-actions__button').click()
  await page.locator('.array-actions__remove:visible').click()
  await saveInAdmin(page)
  await visitor.goto('/fr')
  await expect(links).toHaveText(['Instagram', 'YouTube'])
  await expect(menuLinks).toHaveCount(2)

  await saveLinks([])
  await visitor.goto('/fr')
  await expect(visitor.locator('.community__social')).toHaveCount(0)
  await expect(menuLinks).toHaveCount(0)
})
