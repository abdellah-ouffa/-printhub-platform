import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { expectNoHorizontalOverflow, openWorkspace } from '../support/enquiryWorkspace.js'
import { resetProtection } from '../support/forms.js'
import { casablancaDate, columns } from '../support/quoteSpecifications.js'
import { sql } from '../support/rowLocks.js'
import { staffApi, uniqueName } from '../support/staff.js'

test.beforeEach(() => resetProtection())

function addMonth(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return new Date(Date.UTC(year, month, Math.min(day, last))).toISOString().slice(0, 10)
}

function fullDate(iso, locale) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
    timeZone: 'UTC',
    calendar: 'gregory',
    numberingSystem: 'latn',
  }).format(new Date(Date.UTC(year, month - 1, day)))
}

const savedNamed = (name) =>
  Number(sql(`SELECT count(*) FROM quote_requests WHERE name = '${name}'`))

async function fillContact(page, name) {
  await page.locator('.form input[name="name"]').fill(name)
  await page.locator('.form input[name="contact"]').fill('calendrier@example.test')
}

test('a visitor picks a date with the keyboard and staff see the exact day and quantity', async ({
  page,
  browser,
}) => {
  const admin = await staffApi('admin')
  const name = uniqueName('Client calendrier')
  const today = casablancaDate(0)
  const chosen = addMonth(casablancaDate(1))
  await page.goto('/fr/quote')
  await fillContact(page, name)
  await page.getByLabel('Quantité').fill('750')
  await page.getByLabel('Format ou dimensions').fill('A5 recto verso')
  await expect(page.locator('.datefield')).toHaveCount(0)
  await page.getByLabel('À une date précise').check()

  const trigger = page.locator('.datefield__trigger')
  await expect(trigger).toHaveText('Choisir une date')
  await expect(page.locator('.datefield__note')).toHaveText(
    'Date souhaitée, sous réserve de confirmation par PrintHub.',
  )
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Choisir la date souhaitée' })
  await expect(dialog).toBeVisible()
  await expect(dialog).not.toHaveAttribute('aria-modal', 'true')
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  const todayButton = dialog.locator(`[data-date="${today}"]`)
  await expect(todayButton).toBeFocused()
  await expect(todayButton).toHaveAttribute('aria-current', 'date')
  await expect(todayButton).toHaveAccessibleName(`${fullDate(today, 'fr-MA')}, aujourd’hui`)
  await expect(dialog.getByRole('button', { name: 'Mois précédent' })).toBeDisabled()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('PageDown')
  await expect(dialog.locator(`[data-date="${chosen}"]`)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveText(new RegExp(`^${fullDate(chosen, 'fr-MA')}$`, 'i'))
  await expect(page.locator('input[name="preferredDate"]')).toHaveValue(chosen)

  await expect(page.locator('input[name="service"]:checked')).toHaveCount(0)
  await page.locator('.form button[type="submit"]').click()
  await expect(page.locator('.form--sent')).toBeVisible()
  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]
  const id = Number(sql(`SELECT id FROM quote_requests WHERE reference = '${reference}'`))
  try {
    expect(columns(id)).toBe(`750|${chosen}|specific|NULL|NULL`)
    expect(sql(`SELECT dimensions FROM quote_requests WHERE id = ${id}`)).toBe('A5 recto verso')
    const { context, page: staff, workspace } = await openWorkspace(browser, { id })
    await expect(workspace.locator(`time[datetime="${chosen}"]`)).toHaveText(
      fullDate(chosen, 'fr-MA'),
    )
    const quantity = workspace.locator('.printhub-enquiry__entry', {
      has: staff.locator('dt', { hasText: /^Quantité$/ }),
    })
    await expect(quantity.locator('dd')).toHaveText('750')
    await context.close()
  } finally {
    assertCleanedUp(await removeQuotes(admin, [id]))
  }
})

test('the calendar keeps past days out of reach and closes the way people expect', async ({
  page,
}) => {
  const today = casablancaDate(0)
  await page.goto('/en/quote')
  await page.getByLabel('On a specific date').check()
  const trigger = page.locator('.datefield__trigger')
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Choose your preferred date' })
  await expect(dialog.locator('th').first()).toHaveAttribute('abbr', 'Monday')
  const pastDays = dialog.locator('[data-date]:disabled')
  for (const day of await dialog.locator('[data-date]').all()) {
    const date = await day.getAttribute('data-date')
    if (date < today) await expect(day).toBeDisabled()
    else await expect(day).toBeEnabled()
  }
  expect(await pastDays.count()).toBe(Number(today.slice(8, 10)) - 1)
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.locator(`[data-date="${today}"]`)).toBeFocused()
  await page.keyboard.press('PageUp')
  await expect(dialog.locator(`[data-date="${today}"]`)).toBeFocused()
  await page.keyboard.press('End')
  await page.keyboard.press('Home')
  await expect(dialog.locator('[tabindex="0"]')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await trigger.click()
  await expect(dialog).toBeVisible()
  await page.locator('.form__head h3').click()
  await expect(dialog).toHaveCount(0)

  await trigger.click()
  await dialog.getByRole('button', { name: 'Close' }).focus()
  await page.keyboard.press('Tab')
  await expect(dialog).toHaveCount(0)

  await trigger.click()
  const next = dialog.getByRole('button', { name: 'Next month' })
  const title = dialog.locator('h4')
  const before = await title.innerText()
  await next.click()
  await expect(title).not.toHaveText(before)
  await expect(next).toBeFocused()
  await dialog.getByRole('button', { name: 'Previous month' }).click()
  await expect(title).toHaveText(before)
  await expect(dialog.locator(`[data-date="${today}"]`)).toBeFocused()
  await dialog.locator(`[data-date="${today}"]`).click()
  await expect(trigger).toHaveText(`${fullDate(today, 'en-GB')}`)
  await trigger.click()
  await dialog.getByRole('button', { name: 'Clear' }).click()
  await expect(trigger).toHaveText('Choose a date')
  await expect(page.locator('input[name="preferredDate"]')).toHaveValue('')
})

test('Arabic mirrors the arrow keys and keeps Latin digits', async ({ page }) => {
  const today = casablancaDate(0)
  const tomorrow = casablancaDate(1)
  await page.goto('/ar/quote')
  await page.getByLabel('في تاريخ محدّد').check()
  const trigger = page.locator('.datefield__trigger')
  await expect(trigger).toHaveText('اختيار تاريخ')
  await expect(page.locator('.datefield__note')).toContainText('PrintHub')
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'اختيار التاريخ المرغوب' })
  await expect(dialog.locator('th').first()).toHaveAttribute('abbr', 'الاثنين')
  await expect(dialog.locator(`[data-date="${today}"]`)).toHaveText(String(Number(today.slice(8))))
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.locator(`[data-date="${tomorrow}"]`)).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(dialog.locator(`[data-date="${today}"]`)).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await expect(trigger).toHaveText(fullDate(tomorrow, 'ar-MA'))
  await expect(trigger).toBeFocused()
})

for (const [locale, specific] of [
  ['fr', 'À une date précise'],
  ['en', 'On a specific date'],
  ['ar', 'في تاريخ محدّد'],
]) {
  test(`the ${locale} calendar keeps its width and leaves room between weekday names`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/quote`)
    await page.getByLabel(specific).check()
    await page.locator('.datefield__trigger').click()
    const calendar = page.locator('.calendar')
    await expect(calendar).toBeVisible()
    const box = await calendar.boundingBox()
    expect(Math.round(box.width)).toBe(360)
    const headers = await calendar.locator('th').evaluateAll((cells) =>
      cells.map((cell) => {
        const range = document.createRange()
        range.selectNodeContents(cell)
        const text = range.getBoundingClientRect()
        const own = cell.getBoundingClientRect()
        return {
          overflow: cell.scrollWidth - cell.clientWidth,
          inside: text.left >= own.left - 0.5 && text.right <= own.right + 0.5,
          left: text.left,
          right: text.right,
          lines: range.getClientRects().length,
        }
      }),
    )
    expect(headers).toHaveLength(7)
    const ordered = [...headers].sort((a, b) => a.left - b.left)
    for (const [index, header] of ordered.entries()) {
      expect(header.overflow).toBeLessThanOrEqual(0)
      expect(header.inside).toBe(true)
      expect(header.lines).toBeLessThanOrEqual(1)
      if (index > 0) expect(header.left - ordered[index - 1].right).toBeGreaterThanOrEqual(4)
    }
  })
}

test('missing or refused dates and quantities are explained next to the field and nothing is saved', async ({
  page,
}) => {
  const name = uniqueName('Client refus')
  await page.goto('/fr/quote')
  await fillContact(page, name)
  const quantity = page.getByLabel('Quantité')
  await quantity.fill('2,5')
  await quantity.blur()
  const summary = page.getByRole('group', { name: 'Vérifiez ces points avant l’envoi' })
  const quantityText = 'Indiquez une quantité en nombre entier, par exemple 500.'
  const quantityError = page.locator('.form .field__error', { hasText: quantityText })
  await expect(quantityError).toHaveCount(0)

  await page.getByLabel('À une date précise').check()
  await page.locator('.form button[type="submit"]').click()
  await expect(quantityError).toBeVisible()
  await expect(summary).toBeFocused()
  await summary.getByRole('link', { name: quantityText }).click()
  await expect(quantity).toBeFocused()
  await expect(quantity).toHaveAttribute('aria-invalid', 'true')
  expect((await quantity.getAttribute('aria-describedby')).split(' ')).toContain(
    await quantityError.getAttribute('id'),
  )
  const dateError = page.locator('.form .field__error', {
    hasText: 'Choisissez la date souhaitée.',
  })
  await expect(dateError).toHaveCount(0)

  await quantity.fill('0')
  await expect(quantityError).toHaveCount(0)
  await page.locator('.form button[type="submit"]').click()
  await expect(quantityError).toBeVisible()
  await quantity.fill('')
  await page.locator('.form button[type="submit"]').click()
  await expect(dateError).toBeVisible()
  await expect(quantityError).toHaveCount(0)
  const trigger = page.getByRole('button', { name: 'Date souhaitée (requise) Choisir une date' })
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('link')).toHaveText(['Choisissez la date souhaitée.'])
  await summary.getByRole('link').press('Enter')
  await expect(trigger).toBeFocused()
  await expect(trigger).toHaveRole('button')
  await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
  await expect(trigger).toHaveAttribute('data-invalid', 'true')
  for (const unsupported of ['role', 'aria-required', 'aria-invalid', 'aria-errormessage']) {
    await expect(trigger).not.toHaveAttribute(unsupported)
  }
  await expect(trigger).toHaveAccessibleDescription(
    'Date souhaitée, sous réserve de confirmation par PrintHub. Choisissez la date souhaitée.',
  )
  const describedBy = await trigger.getAttribute('aria-describedby')
  expect(describedBy.split(' ')).toContain(await dateError.getAttribute('id'))

  for (const [tampered, message] of [
    [casablancaDate(-1), 'Cette date est passée. Choisissez aujourd’hui ou une date à venir.'],
    ['2031-02-30', 'Cette date n’existe pas. Choisissez une date valide.'],
  ]) {
    await page.locator('input[name="preferredDate"]').evaluate((input, value) => {
      input.value = value
    }, tampered)
    await page.locator('.form button[type="submit"]').click()
    await expect(page.locator('.form .field__error', { hasText: message })).toBeVisible()
    await expect(summary).toBeFocused()
    await summary.getByRole('link', { name: message }).click()
    await expect(trigger).toBeFocused()
  }
  expect(savedNamed(name)).toBe(0)
})

test('the date picker suits the screen it is used on @responsive', async ({ page }) => {
  await page.goto('/fr/quote')
  await page.getByLabel('À une date précise').check()
  const trigger = page.locator('.datefield__trigger')
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Choisir la date souhaitée' })
  await expect(dialog).toBeVisible()
  const width = page.viewportSize().width
  const box = await dialog.boundingBox()
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(width + 1)
  for (const day of await dialog.locator('[data-date]:not(:disabled)').all()) {
    const size = await day.boundingBox()
    expect(size.height).toBeGreaterThanOrEqual(40)
  }
  if (width <= 760) {
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden')
    await dialog.getByRole('button', { name: 'Fermer' }).focus()
    await page.keyboard.press('Tab')
    await expect(dialog.getByRole('button', { name: 'Mois suivant' })).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(dialog.getByRole('button', { name: 'Fermer' })).toBeFocused()
    await page.locator('.datefield__backdrop').click({ position: { x: 10, y: 10 } })
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden')
  } else {
    await expect(dialog).not.toHaveAttribute('aria-modal', 'true')
    await page.keyboard.press('Escape')
  }
  await expectNoHorizontalOverflow(page)
})
