import { expect, test } from '@playwright/test'
import { formHeaders, resetProtection } from '../support/forms.js'
import { BASE_URL, staffApi, uniqueName, visitorApi } from '../support/staff.js'

const PASSWORD = 'Imprimerie2026'
const emailFor = (label) => `${uniqueName(label).replace(/\s+/g, '-').toLowerCase()}@example.com`

test.beforeEach(() => resetProtection())

async function removeCustomer(admin, email) {
  const { docs } = await (
    await admin.get(`/api/customers?where[email][equals]=${encodeURIComponent(email)}&depth=0`)
  ).json()
  for (const customer of docs) {
    const quotes = await (
      await admin.get(`/api/quote-requests?where[customer][equals]=${customer.id}&depth=0`)
    ).json()
    for (const quote of quotes.docs) await admin.delete(`/api/quote-requests/${quote.id}`)
    await admin.delete(`/api/customers/${customer.id}`)
  }
}

async function customerApi(email) {
  const api = await visitorApi()
  const response = await api.post('/forms/signup', {
    headers: await formHeaders(api, 'signup'),
    data: {
      accountType: 'person',
      name: 'Client Essai',
      email,
      password: PASSWORD,
      terms: true,
      newsletter: false,
      locale: 'fr',
    },
  })
  expect(response.status()).toBe(201)
  return api
}

test('signup waits for hydration and accepts one normal company selection', async ({ page }) => {
  const scripts = Promise.withResolvers()
  await page.route('**/_next/static/**', async (route) => {
    if (route.request().resourceType() === 'script') await scripts.promise
    await route.continue()
  })
  const form = page.locator('.signup__form')
  const company = form.getByRole('radio', { name: 'Entreprise' })
  try {
    await page.goto('/fr/account', { waitUntil: 'commit' })
    await expect(company).toBeDisabled()
    await expect(form.locator('.signup__submit')).toBeDisabled()
    scripts.resolve()
    await expect(company).toBeEnabled()
    await form.locator('label[for="signup-company"]').click()
    await expect(company).toBeChecked()
    await expect(form.locator('input[name="company"]')).toBeVisible()
  } finally {
    scripts.resolve()
  }
})

test('a visitor signs up, sends a prefilled request, follows it and signs back in @responsive', async ({
  page,
}) => {
  const admin = await staffApi('admin')
  const email = emailFor('client')
  const form = page.locator('.signup__form')
  await page.goto('/fr/account')
  await expect(page.locator('h1')).toContainText('compte PrintHub')
  const company = page.getByRole('radio', { name: 'Entreprise' })
  await expect(company).toBeEnabled()
  await form.locator('label[for="signup-company"]').click()
  await expect(company).toBeChecked()
  await expect(form.locator('input[name="company"]')).toBeVisible()
  await form.locator('.signup__submit').click()
  await expect(form.locator('.signup__summary')).toHaveText(
    'Corrigez les champs signalés pour continuer.',
  )
  await expect(form.locator('input[name="company"]')).toBeFocused()

  await form.locator('input[name="company"]').fill('Atlas Café')
  await form.locator('input[name="name"]').fill('Salma Idrissi')
  await form.locator('input[name="email"]').fill(email)
  const password = form.locator('input[name="password"]')
  await password.fill('court')
  await expect(form.locator('.password__rules li.is-met')).toHaveCount(0)
  await password.fill(PASSWORD)
  await expect(form.locator('.password__rules li.is-met')).toHaveCount(2)
  await form.locator('.password__toggle').click()
  await expect(password).toHaveAttribute('type', 'text')
  await form.locator('input[name="terms"]').check()
  await form.locator('.signup__submit').click()

  await expect(page.locator('h1')).toContainText('Salma')
  await expect(page.locator('.account__welcome')).toBeVisible()
  await expect(page.locator('.requests__empty')).toBeVisible()
  await expect(page.locator('.account__details')).toContainText('Atlas Café')

  await page.goto('/fr/contact')
  await expect(page.locator('.form input[name="name"]')).toHaveValue('Salma Idrissi')
  await expect(page.locator('.form input[name="contact"]')).toHaveValue(email)
  await page.locator('.form textarea').fill('Bonjour, un devis pour 500 gobelets.')
  await page.locator('.form button[type="submit"]').click()
  await expect(page.locator('.form--sent')).toBeVisible()
  const reference = /PH-\d{4}-\w{8}/.exec(await page.locator('.form--sent').innerText())[0]

  await page.goto('/fr/account')
  const request = page.locator('.request').first()
  await expect(request).toContainText(reference)
  await expect(request).toContainText('Reçue')
  await expect(request.locator('.request__steps li.is-done')).toHaveCount(1)

  await page.locator('.account__signout').click()
  await expect(page.getByRole('tab', { name: 'Connexion' })).toBeVisible()
  await page.getByRole('tab', { name: 'Connexion' }).click()
  await expect(page).toHaveURL(/mode=login/)
  await form.locator('input[name="email"]').fill(email)
  await form.locator('input[name="password"]').fill('MauvaisMot2026')
  await form.locator('.signup__submit').click()
  await expect(form.locator('.signup__summary')).toHaveText('E-mail ou mot de passe incorrect.')
  await form.locator('input[name="password"]').fill(PASSWORD)
  await form.locator('.signup__submit').click()
  await expect(page.locator('.request').first()).toContainText(reference)

  await removeCustomer(admin, email)
})

test('the sign-up page works in Arabic and English with keyboard tabs', async ({ page }) => {
  await page.goto('/ar/account')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('h1')).toContainText('حسابكم في PrintHub')
  const signupTab = page.getByRole('tab', { name: 'إنشاء حساب' })
  await signupTab.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('tab', { name: 'تسجيل الدخول' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page.getByRole('tab', { name: 'تسجيل الدخول' })).toBeFocused()
  await page.goto('/en/account?mode=login')
  await expect(page.locator('h1')).toContainText('see you again')
  await expect(page.locator('.google-btn')).toHaveCount(0)
})

test('an email can only have one account', async () => {
  const admin = await staffApi('admin')
  const email = emailFor('double')
  await customerApi(email)
  const visitor = await visitorApi()
  const second = await visitor.post('/forms/signup', {
    headers: await formHeaders(visitor, 'signup'),
    data: {
      accountType: 'person',
      name: 'Autre',
      email: email.toUpperCase(),
      password: PASSWORD,
      terms: true,
      locale: 'fr',
    },
  })
  expect(second.status()).toBe(409)
  expect(await second.json()).toMatchObject({ error: 'email-taken' })
  await removeCustomer(admin, email)
})

test('customers stay out of the admin and only see their own data', async ({ browser }) => {
  const admin = await staffApi('admin')
  const [first, second] = [emailFor('premier'), emailFor('second')]
  const customer = await customerApi(first)
  await customerApi(second)

  expect((await customer.get('/api/users')).status()).toBe(403)
  expect((await customer.get('/api/quote-requests')).status()).toBe(403)
  const { docs } = await (await customer.get('/api/customers?depth=0')).json()
  expect(docs.map((doc) => doc.email)).toEqual([first])
  expect(docs[0].googleId).toBeUndefined()

  const me = docs[0]
  const takeOver = await customer.patch(`/api/customers/${me.id}`, {
    data: { googleId: 'stolen', termsAcceptedAt: null },
  })
  const after = await (await admin.get(`/api/customers/${me.id}?depth=0`)).json()
  expect(after.googleId ?? null).toBeNull()
  expect(after.termsAcceptedAt).toBeTruthy()
  expect([200, 403]).toContain(takeOver.status())

  const created = await (
    await visitorApi()
  ).post('/api/customers', {
    data: { email: emailFor('direct'), password: PASSWORD, name: 'Direct' },
  })
  expect(created.status()).toBe(403)

  const context = await browser.newContext({ baseURL: BASE_URL })
  const cookies = (await customer.storageState()).cookies
  await context.addCookies(cookies)
  const page = await context.newPage()
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: /Unauthorized/ })).toBeVisible()
  await expect(page.getByText('Comptes équipe')).toHaveCount(0)
  await context.close()

  await removeCustomer(admin, first)
  await removeCustomer(admin, second)
})

test('sign-up and sign-in refuse other sites', async () => {
  const outsider = await (
    await import('@playwright/test')
  ).request.newContext({ baseURL: BASE_URL, extraHTTPHeaders: { Origin: 'https://evil.example' } })
  const signup = await outsider.post('/forms/signup', { data: {} })
  const login = await outsider.post('/forms/login', { data: {} })
  expect(signup.status()).toBe(403)
  expect(login.status()).toBe(403)
})
