import { expect, test } from '@playwright/test'
import { assertCleanedUp, removeQuotes } from '../support/accounts.js'
import { resetProtection } from '../support/forms.js'
import { sql } from '../support/rowLocks.js'
import { staffApi, uniqueName } from '../support/staff.js'

test.beforeEach(() => resetProtection())

const savedNamed = (name) =>
  Number(sql(`SELECT count(*) FROM quote_requests WHERE name = '${name}'`))

function keyOf(request) {
  const body = request.postDataBuffer()?.toString('latin1') ?? ''
  return /name="submissionKey"\r\n\r\n([0-9a-f-]{36})/.exec(body)?.[1] ?? null
}

async function tryToSendUnhydrated(page, name) {
  const requested = []
  page.on('request', (request) => requested.push(request.url()))
  await page.goto('/fr/quote')
  const form = page.locator('form.form')
  await expect(form).toHaveAttribute('method', 'post')
  const send = form.locator('button[type="submit"]')
  await expect(send).toBeDisabled()
  await form.locator('input[name="name"]').fill(name)
  await form.locator('input[name="contact"]').fill('sans-script@example.test')
  await form.locator('input[name="contact"]').press('Enter')
  await form.locator('input[name="name"]').press('Enter')
  await page.waitForTimeout(1000)
  const address = new URL(page.url())
  expect(address.pathname).toBe('/fr/quote')
  expect(address.search).toBe('')
  expect(requested.filter((url) => url.includes('sans-script') || url.includes('Client'))).toEqual(
    [],
  )
  await expect(form.locator('input[name="name"]')).toHaveValue(name)
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('the quote form cannot put customer details in the address', async ({ page }) => {
    const name = uniqueName('Client sans script')
    await tryToSendUnhydrated(page, name)
    expect(savedNamed(name)).toBe(0)
  })
})

test('a quote form whose scripts never load cannot put customer details in the address', async ({
  page,
}) => {
  const name = uniqueName('Client non hydraté')
  await page.route('**/_next/static/chunks/**', (route) => route.abort())
  await tryToSendUnhydrated(page, name)
  expect(savedNamed(name)).toBe(0)
})

test('a quote is sent once, the form is locked while sending and edits get a new key', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  const name = uniqueName('Client envoi unique')
  const keys = []
  let mode = 'abort'
  let release = () => {}
  const held = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/forms/quote', async (route) => {
    keys.push(keyOf(route.request()))
    if (mode === 'abort') return route.abort()
    await held
    return route.continue()
  })
  await page.goto('/en/quote')
  const form = page.locator('form.form')
  const nameField = form.locator('input[name="name"]')
  const message = form.locator('textarea[name="message"]')
  const send = form.locator('button[type="submit"]')
  const failure = page.getByText('Sending failed. Your details are still here, please try again.')
  await nameField.fill(name)
  await form.locator('input[name="contact"]').fill('unique@example.test')
  await message.fill('First wording')

  await send.click()
  await expect(failure).toBeVisible()
  await expect(page.getByRole('group', { name: 'Check these points before sending' })).toBeFocused()
  await expect(nameField).toBeEnabled()
  await expect(message).toHaveValue('First wording')
  await send.click()
  await expect.poll(() => keys.length).toBe(2)
  await expect(failure).toBeVisible()
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/)
  expect(keys[1]).toBe(keys[0])

  await message.fill('Second wording')
  mode = 'hold'
  try {
    await form.evaluate((element) => {
      element.requestSubmit()
      element.requestSubmit()
    })
    await expect.poll(() => keys.length).toBe(3)
    await expect(send).toHaveAttribute('aria-disabled', 'true')
    await expect(send).toHaveAttribute('aria-busy', 'true')
    await expect(nameField).toBeDisabled()
    await expect(message).toBeDisabled()
    await form.evaluate((element) => element.requestSubmit())
  } finally {
    release()
  }
  await expect(page.locator('.form--sent')).toBeVisible()
  await page.waitForTimeout(1000)
  expect(keys).toHaveLength(3)
  expect(keys[2]).not.toBe(keys[0])

  const rows = sql(
    `SELECT id || '|' || submission_key || '|' || message FROM quote_requests WHERE name = '${name}'`,
  )
    .split('\n')
    .filter(Boolean)
  expect(rows).toHaveLength(1)
  const [id, key, saved] = rows[0].split('|')
  try {
    expect(key).toBe(keys[2])
    expect(saved).toBe('Second wording')
  } finally {
    assertCleanedUp(await removeQuotes(admin, [Number(id)]))
  }
})
