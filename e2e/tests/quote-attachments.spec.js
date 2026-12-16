import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { createPdf } from '../support/pdf.js'
import {
  MAX_BYTES,
  TEXT,
  pdf,
  fileInput,
  fileNames,
  noHorizontalOverflow,
  belowHeader,
} from '../support/quoteForm.js'
import { sql } from '../support/rowLocks.js'
import { staffApi, uniqueName } from '../support/staff.js'

test.beforeEach(() => resetProtection())

test('files are checked before upload, can be removed, and only the kept ones are sent', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  const name = uniqueName('Client fichiers')
  await page.addInitScript(() => {
    const send = window.fetch
    window.__sentAttachments = []
    window.fetch = (input, init) => {
      if (String(input).endsWith('/forms/quote') && init?.body instanceof FormData) {
        window.__sentAttachments.push(init.body.getAll('attachments').map((file) => file.name))
      }
      return send(input, init)
    }
  })
  await page.goto('/fr/quote')
  const files = [
    pdf('plan-a.pdf', 10),
    pdf('plan-b.pdf', 2000),
    pdf('plan-c.pdf', 4000),
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('notes') },
    { name: 'trop-lourd.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(MAX_BYTES + 1) },
  ]
  await fileInput(page).setInputFiles(files)
  await expect(fileNames(page)).toHaveText(['plan-a.pdf', 'plan-b.pdf', 'plan-c.pdf'])
  const problems = page.locator('.form .attach .field__error p')
  await expect(problems).toHaveText([
    'notes.txt n’a pas été ajouté : seuls les fichiers PDF, JPG, PNG et WebP sont acceptés.',
    /^trop-lourd\.pdf n’a pas été ajouté : il dépasse 10\sMo\.$/,
  ])
  await expect(fileInput(page)).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('.form .attach [role="status"]')).toHaveText(
    /^Fichiers ajoutés : 3\. notes\.txt/,
  )
  await expect(page.getByRole('list', { name: 'Fichiers sélectionnés : 3 sur 5' })).toBeVisible()

  await fileInput(page).setInputFiles([
    pdf('plan-d.pdf', 20),
    pdf('plan-e.pdf', 30),
    pdf('plan-f.pdf', 40),
  ])
  await expect(fileNames(page)).toHaveCount(5)
  await expect(problems).toHaveText(['plan-f.pdf n’a pas été ajouté : 5 fichiers au maximum.'])

  await page.getByRole('button', { name: 'Retirer plan-b.pdf' }).click()
  await expect(page.getByRole('button', { name: 'Retirer plan-c.pdf' })).toBeFocused()
  await expect(page.locator('.form .attach [role="status"]')).toHaveText('plan-b.pdf retiré.')
  await expect(problems).toHaveCount(0)
  await expect(fileInput(page)).not.toHaveAttribute('aria-invalid')
  for (const removed of ['plan-d.pdf', 'plan-e.pdf']) {
    await page.getByRole('button', { name: `Retirer ${removed}` }).click()
  }
  await expect(fileNames(page)).toHaveText(['plan-a.pdf', 'plan-c.pdf'])
  await expect(page.locator('.form .file__size').first()).toHaveText(/^\d+(,\d)?\sko$/)

  await page.locator('.form input[name="quantity"]').fill('250')
  await page.locator('.form textarea[name="message"]').fill('Deux plans joints.')
  await page.locator('.form input[name="contact"]').fill('fichiers@example.test')
  await page.locator('.form button[type="submit"]').click()
  const summary = page.getByRole('group', { name: TEXT.fr.summary })
  await expect(summary).toBeFocused()
  expect(await belowHeader(page, summary)).toBe(true)
  await expect(fileNames(page)).toHaveText(['plan-a.pdf', 'plan-c.pdf'])
  await expect(page.locator('.form input[name="quantity"]')).toHaveValue('250')
  await expect(page.locator('.form textarea[name="message"]')).toHaveValue('Deux plans joints.')
  await summary.getByRole('link', { name: 'Indiquez votre nom.' }).click()
  const nameField = page.locator('.form input[name="name"]')
  await expect(nameField).toBeFocused()
  await expect.poll(() => belowHeader(page, nameField)).toBe(true)

  await nameField.fill(name)
  await expect(summary).toBeHidden()
  await page.locator('.form button[type="submit"]').click()
  const heading = page.getByRole('heading', { name: TEXT.fr.sent })
  await expect(heading).toBeFocused()
  expect(await belowHeader(page, heading)).toBe(true)
  await expect(page.locator('.form--sent .form__next')).toHaveText(
    'L’atelier étudie votre demande et vous recontacte avec les coordonnées indiquées.',
  )
  expect(new URL(page.url()).search).toBe('')
  expect(await page.evaluate(() => window.__sentAttachments)).toEqual([
    ['plan-a.pdf', 'plan-c.pdf'],
    ['plan-a.pdf', 'plan-c.pdf'],
  ])

  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]
  const id = Number(sql(`SELECT id FROM quote_requests WHERE reference = '${reference}'`))
  try {
    const sizes = sql(
      `SELECT string_agg(filesize::text, ',' ORDER BY filesize) FROM enquiry_artwork WHERE quote_id = ${id}`,
    )
    expect(sizes).toBe(`${createPdf(10).length},${createPdf(4000).length}`)
  } finally {
    assertCleanedUp(await removeQuotes(admin, [id]))
  }
})

test('a server refusal of a file is linked from the summary and keeps the other values', async ({
  page,
}) => {
  const name = uniqueName('Client fichier refusé')
  await page.goto('/en/quote')
  await fileInput(page).setInputFiles({
    name: 'disguised.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('not really a pdf'),
  })
  await page.locator('.form input[name="name"]').fill(name)
  await page.locator('.form input[name="contact"]').fill('refused@example.test')
  await page.locator('.form button[type="submit"]').click()
  const summary = page.getByRole('group', { name: TEXT.en.summary })
  await expect(summary).toBeFocused()
  const link = summary.getByRole('link', {
    name: 'One file is not a readable PDF, JPG, PNG or WebP.',
  })
  await link.press('Enter')
  await expect(fileInput(page)).toBeFocused()
  await expect(fileInput(page)).toHaveAttribute('aria-invalid', 'true')
  await expect(fileNames(page)).toHaveText(['disguised.pdf'])
  await expect(page.locator('.form input[name="name"]')).toHaveValue(name)
  await page.getByRole('button', { name: 'Remove disguised.pdf' }).click()
  await expect(fileInput(page)).toBeFocused()
  await expect(summary).toBeHidden()
  expect(Number(sql(`SELECT count(*) FROM quote_requests WHERE name = '${name}'`))).toBe(0)
})

test('sending is announced once and success moves focus to the confirmation @responsive', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  let release = () => {}
  const held = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/forms/quote', async (route) => {
    await held
    return route.continue()
  })
  await page.goto('/ar/quote')
  await page.locator('.form input[name="name"]').fill(uniqueName('عميل تأكيد'))
  await page.locator('.form input[name="contact"]').fill('confirm@example.test')
  await page.locator('.form button[type="submit"]').click()
  const live = page.locator('form.form > [role="status"]')
  await expect(live).toHaveText(['', 'جارٍ الإرسال…'])
  release()
  const heading = page.getByRole('heading', { name: TEXT.ar.sent })
  await expect(heading).toBeFocused()
  expect(await belowHeader(page, heading)).toBe(true)
  await expect(page.locator('.form--sent [role="status"], .form--sent [role="alert"]')).toHaveCount(
    0,
  )
  expect(await noHorizontalOverflow(page)).toBe(true)
  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]
  const id = Number(sql(`SELECT id FROM quote_requests WHERE reference = '${reference}'`))
  assertCleanedUp(await removeQuotes(admin, [id]))
})
