import { expect, test } from '@playwright/test'
import { firstMediaId, staffApi, uniqueName, visitorApi } from '../support/staff.js'
import { resetProtection } from '../support/forms.js'

test.beforeEach(() => resetProtection())

const moveTo = async (page, target) => {
  await target.waitFor()
  const box = await target.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 })
}
const shownImage = (page) => page.locator('.products__slide .products__photo')

test('hovering a family and its products opens the panel and changes the image', async ({
  page,
}) => {
  await page.goto('/fr')
  await moveTo(page, page.locator('.products__tab').nth(2))
  await expect(page.locator('.products__panel')).toBeVisible()
  const links = page.locator('.products__pane:not([inert]) .products__link')
  await moveTo(page, links.nth(0))
  const first = await shownImage(page).last().getAttribute('src')
  await moveTo(page, links.nth(3))
  await expect(shownImage(page).last()).not.toHaveAttribute('src', first)
  await expect(page.locator('.products__name')).toHaveText(
    await links.nth(3).locator('span').innerText(),
  )
  await page.mouse.move(700, 880)
  await expect(page.locator('.products__panel')).not.toBeVisible()
})

test('switching category keeps the same panel open without a flash', async ({ page }) => {
  await page.goto('/fr')
  const tabs = page.locator('.products__tab')
  await moveTo(page, tabs.nth(2))
  const panel = page.locator('.products__panel')
  await expect(panel).toBeVisible()
  await expect(panel).toHaveCSS('opacity', '1')
  await page.evaluate(() => {
    const open = document.querySelector('.products__panel')
    window.lowest = { opacity: 1, height: new Set() }
    const watch = () => {
      const now = document.querySelector('.products__panel')
      const opacity = now === open ? Number(getComputedStyle(now).opacity) : 0
      window.lowest.opacity = Math.min(window.lowest.opacity, opacity)
      window.lowest.height.add(open.offsetHeight)
      requestAnimationFrame(watch)
    }
    watch()
  })
  for (const index of [3, 4, 7, 5]) {
    await moveTo(page, tabs.nth(index))
    await expect(tabs.nth(index)).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.products__name')).toBeVisible()
  }
  expect(await page.evaluate(() => [window.lowest.opacity, window.lowest.height.size])).toEqual([
    1, 1,
  ])
})

test('the product bar scrolls away with the page', async ({ page }) => {
  await page.goto('/fr')
  await page.mouse.wheel(0, 900)
  await expect(page.locator('.products')).not.toBeInViewport()
})

test('the product menu works with the keyboard', async ({ page }) => {
  await page.goto('/fr')
  const tab = page.locator('.products__tab').nth(1)
  await tab.focus()
  await page.keyboard.press('Enter')
  await expect(tab).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  await expect(page.locator('.products__pane:not([inert]) .products__link').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('.products__panel')).not.toBeVisible()
  await expect(tab).toBeFocused()
})

test('every product menu link opens a page', async ({ page, request }) => {
  await page.goto('/ar')
  const links = new Set()
  const tabs = page.locator('.products__tab')
  for (let index = 0; index < (await tabs.count()); index += 1) {
    await tabs.nth(index).click()
    await expect(tabs.nth(index)).toHaveAttribute('aria-expanded', 'true')
    for (const href of await page
      .locator('.products__pane:not([inert]) .products__link')
      .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href'))))
      links.add(href)
  }
  expect(links.size).toBeGreaterThan(5)
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200)
})

test('the mobile menu lists products with their images @responsive', async ({ page }, info) => {
  test.skip(info.project.name === 'desktop', 'The menu button only exists on small screens.')
  await page.goto('/fr')
  await expect(page.locator('.products')).not.toBeVisible()
  await page.locator('.header__mobile button').click()
  const family = page.locator('.menu__families details').nth(1)
  await family.locator('summary').click()
  await expect(family.locator('.menu__product img').first()).toBeVisible()
  await family.locator('.menu__product').first().click()
  await expect(page).toHaveURL(/\/fr\/catalogue\//)
  await expect(page.locator('#site-menu')).not.toBeVisible()
})

test('staff changes to the product menu reach the website', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const title = uniqueName('Famille')
  const image = await firstMediaId(editor)
  const created = await editor.post('/api/product-families?locale=fr', {
    data: {
      title,
      image,
      visibility: 'visible',
      _status: 'published',
      groups: [
        {
          title: 'Colonne',
          items: [{ label: `Produit ${title}`, description: `Texte ${title}`, image }],
        },
      ],
    },
  })
  expect(created.status()).toBe(201)
  const { id } = (await created.json()).doc
  try {
    expect(await (await visitor.get('/fr')).text()).toContain(`Produit ${title}`)
    expect(await (await visitor.get('/fr')).text()).toContain(`Texte ${title}`)
    const hidden = await editor.patch(`/api/product-families/${id}?locale=fr`, {
      data: { visibility: 'hidden', _status: 'published' },
    })
    expect(hidden.status()).toBe(200)
    expect(await (await visitor.get('/fr')).text()).not.toContain(title)
  } finally {
    expect((await admin.delete(`/api/product-families/${id}`)).ok()).toBe(true)
  }
})
