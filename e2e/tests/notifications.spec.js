import { expect, test } from '@playwright/test'
import { findQuote, quoteFields, sendQuote } from '../support/accounts.js'
import { resetProtection, wait } from '../support/forms.js'
import {
  auditCount,
  configureAlerts,
  deliveryStates,
  fullMessage,
  mailpit,
  messagesAbout,
  messagesTo,
} from '../support/mailpit.js'
import {
  ALLOWED_ALERT_RECIPIENTS,
  BASE_URL,
  credentialsFor,
  logInToAdmin,
  staffApi,
  visitorApi,
} from '../support/staff.js'

const [FIRST, SECOND] = ALLOWED_ALERT_RECIPIENTS
const BLOCKED = 'not-allowed@ci.printhub.test'
const HOSTILE = '<script>alert(1)</script> Client'

test.describe.configure({ mode: 'serial' })

let admin
let sales
let catcher

test.beforeAll(async () => {
  admin = await staffApi('admin')
  sales = await staffApi('sales')
  catcher = await mailpit()
  await configureAlerts(admin, {
    enabled: true,
    locale: 'fr',
    quoteRecipients: `${FIRST}\n${SECOND}`,
    contactRecipients: `${FIRST}\n${BLOCKED}`,
  })
})

test.afterAll(async () => {
  await configureAlerts(admin, { enabled: false, quoteRecipients: '', contactRecipients: '' })
})

test.beforeEach(() => resetProtection())

async function arrived(reference, count) {
  await expect
    .poll(async () => (await messagesAbout(catcher, reference)).length, { timeout: 60_000 })
    .toBe(count)
  return messagesAbout(catcher, reference)
}

test('a new quote alerts each allowed recipient exactly once with a safe message', async () => {
  const visitor = await visitorApi()
  const started = Date.now()
  const reference = await sendQuote(
    visitor,
    quoteFields({ name: HOSTILE, dimensions: '<b>3 x 2 m</b>', quantity: '250' }),
  )
  expect(Date.now() - started).toBeLessThan(10_000)
  const quote = await findQuote(sales, reference)

  const messages = await arrived(reference, 2)
  await wait(8_000)
  expect(await messagesAbout(catcher, reference)).toHaveLength(2)
  expect(deliveryStates(quote.id)).toEqual([`${FIRST}:accepted:`, `${SECOND}:accepted:`])

  const recipients = []
  for (const summary of messages) {
    const { message, headers, raw } = await fullMessage(catcher, summary.ID)
    recipients.push(...message.To.map((entry) => entry.Address))
    expect(message.To).toHaveLength(1)
    expect(message.Cc ?? []).toEqual([])
    expect(message.Bcc ?? []).toEqual([])
    expect(message.From).toEqual({ Name: 'PrintHub', Address: 'notifications@ci.printhub.test' })
    expect(message.ReplyTo.map((entry) => entry.Address)).toEqual(['team@ci.printhub.test'])
    expect(message.Subject).toBe(`Nouvelle demande de devis ${reference}`)
    expect(message.Attachments).toEqual([])
    expect(headers['Auto-Submitted']).toEqual(['auto-generated'])
    expect(headers['X-Printhub-Event'] ?? headers['X-PrintHub-Event']).toEqual([
      `enquiry-created:${quote.id}`,
    ])
    expect(message.MessageID).toMatch(
      new RegExp(`^enquiry-created\\.${quote.id}\\.\\d+@ci\\.printhub\\.test$`),
    )
    expect(raw).toMatch(/Content-Type: multipart\/alternative/i)
    expect(message.HTML).not.toContain('<script>')
    expect(message.HTML).not.toContain('<b>3 x 2 m</b>')
    expect(message.HTML).toContain('&lt;script&gt;')
    expect(message.Text).toContain('<script>alert(1)</script> Client')
    expect(message.Text).toContain('Quantité')
    expect(message.Text).not.toContain('client@example.test')
    expect(message.HTML).not.toContain('client@example.test')
    const link = `${BASE_URL}/admin/collections/quote-requests/${quote.id}`
    expect([...message.HTML.matchAll(/href="([^"]+)"/g)].map((match) => match[1])).toEqual([link])
    expect(message.Text).toContain(link)
  }
  expect(recipients.sort()).toEqual([FIRST, SECOND].sort())
})

test('contact alerts never reach a recipient outside the server allowlist', async () => {
  const visitor = await visitorApi()
  const reference = await sendQuote(visitor, quoteFields({ kind: 'contact', name: 'Contact' }))
  const quote = await findQuote(sales, reference)
  await expect
    .poll(() => deliveryStates(quote.id), { timeout: 60_000 })
    .toEqual([`${FIRST}:accepted:`, `${BLOCKED}:blocked:not-allowlisted`])
  const [message] = await arrived(reference, 1)
  expect(message.To.map((entry) => entry.Address)).toEqual([FIRST])
  expect(await messagesTo(catcher, BLOCKED)).toEqual([])
})

test('only staff who can read the enquiry may retry, from the admin origin', async () => {
  const visitor = await visitorApi()
  const reference = await sendQuote(visitor, quoteFields({ kind: 'contact', name: 'Relance' }))
  const quote = await findQuote(sales, reference)
  await expect
    .poll(() => deliveryStates(quote.id), { timeout: 60_000 })
    .toContain(`${BLOCKED}:blocked:not-allowlisted`)
  const path = `/api/quote-requests/${quote.id}/notifications/retry`
  const editor = await staffApi('editor')
  expect((await visitor.post(path)).status()).toBe(403)
  expect((await editor.post(path)).status()).toBe(403)
  expect(
    (await sales.post(path, { headers: { Origin: 'https://attacker.example' } })).status(),
  ).toBe(403)
  expect(auditCount(quote.id)).toBe(0)

  const retried = await sales.post(path)
  expect(retried.status()).toBe(200)
  const body = await retried.json()
  expect(body.requeued).toBe(1)
  expect(JSON.stringify(body)).not.toContain('@')
  expect(auditCount(quote.id)).toBe(1)
  await expect
    .poll(() => deliveryStates(quote.id), { timeout: 60_000 })
    .toEqual([`${FIRST}:accepted:`, `${BLOCKED}:blocked:not-allowlisted`])
  expect(await messagesAbout(catcher, reference)).toHaveLength(1)

  await configureAlerts(admin, { enabled: false })
  try {
    const paused = await sales.post(path)
    expect(paused.status()).toBe(409)
    expect((await paused.json()).error).toBe('notifications-disabled')
    expect(auditCount(quote.id)).toBe(1)
  } finally {
    await configureAlerts(admin, { enabled: true })
  }
})

test('routing settings and delivery records stay private', async () => {
  const visitor = await visitorApi()
  const editor = await staffApi('editor')
  for (const [api, label] of [
    [visitor, 'visitor'],
    [editor, 'editor'],
    [sales, 'sales'],
  ]) {
    const response = await api.get('/api/globals/notification-settings')
    expect(response.status(), label).toBe(403)
  }
  const settings = await (await admin.get('/api/globals/notification-settings')).json()
  expect(settings.quoteRecipients).toContain(FIRST)
  for (const path of ['/api/notification-deliveries', '/api/notification-events']) {
    expect((await admin.get(path)).status()).toBe(404)
  }
  const invalid = await admin.post('/api/globals/notification-settings', {
    data: { quoteRecipients: `${FIRST}\n${FIRST}\nCc: other@example.test` },
  })
  expect(invalid.status()).toBe(400)
})

test('account emails such as password recovery are never sent', async () => {
  const { email } = credentialsFor('admin')
  const visitor = await visitorApi()
  await visitor.post('/api/users/forgot-password', { data: { email } })
  await wait(8_000)
  expect(await messagesTo(catcher, email)).toEqual([])
})

test('staff see a sanitised delivery status on the enquiry', async ({ browser }) => {
  const visitor = await visitorApi()
  const reference = await sendQuote(visitor, quoteFields({ name: 'Statut alerte' }))
  const quote = await findQuote(sales, reference)
  await arrived(reference, 2)
  await expect
    .poll(() => deliveryStates(quote.id), { timeout: 30_000 })
    .toEqual([`${FIRST}:accepted:`, `${SECOND}:accepted:`])
  const context = await browser.newContext({ locale: 'fr' })
  const page = await context.newPage()
  try {
    await logInToAdmin(page, 'sales')
    await page.goto(`/admin/collections/quote-requests/${quote.id}`)
    const panel = page.getByRole('region', { name: 'Alerte e-mail à l’équipe' })
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Alerte e-mail à l’équipe')
    await expect(panel.locator('[data-state="accepted"]')).toHaveCount(2)
    await expect(panel.locator('[data-system="routing"]')).toHaveText('Activé · 2 destinataire(s)')
    await expect(panel.locator('[data-system="worker"]')).toContainText(
      'Actif (boîte de test) · signal reçu',
    )
    await expect(panel).toContainText(
      'Acceptée par le serveur SMTP ne garantit pas l’arrivée en boîte de réception.',
    )
    await expect(panel).not.toContainText('@')
    await expect(panel.getByRole('button')).toHaveCount(0)
  } finally {
    await context.close()
  }
})
