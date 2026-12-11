import { request } from '@playwright/test'
import { createPdf } from './pdf.js'
import { disposableProject } from './disposable.js'
import { formHeaders } from './forms.js'
import { BASE_URL, uniqueName, visitorApi } from './staff.js'

export const PASSWORD = 'Imprimerie2026'

export function requireDisposableStack() {
  disposableProject()
}

export const emailFor = (label) =>
  `${uniqueName(label).replace(/\s+/g, '-').toLowerCase()}@example.com`

export function apiWithCookie(cookie, headers = {}) {
  return request.newContext({
    baseURL: BASE_URL,
    extraHTTPHeaders: { Origin: BASE_URL, ...(cookie ? { Cookie: cookie } : {}), ...headers },
  })
}

export async function sessionToken(api) {
  const { cookies } = await api.storageState()
  return cookies.find((cookie) => cookie.name === 'payload-token')?.value ?? null
}

export async function signUp(label, extra = {}) {
  const api = await visitorApi()
  const email = emailFor(label)
  const response = await api.post('/forms/signup', {
    headers: await formHeaders(api, 'signup'),
    data: {
      accountType: 'person',
      name: `Client ${label}`,
      email,
      phone: '+212 6 11 22 33 44',
      password: PASSWORD,
      terms: true,
      newsletter: false,
      locale: 'fr',
      ...extra,
    },
  })
  if (response.status() !== 201) throw new Error(`signup failed with ${response.status()}`)
  const { user } = await (await api.get('/api/customers/me')).json()
  return { api, email, id: user.id, name: user.name }
}

export const quoteFields = (overrides = {}) => ({
  kind: 'quote',
  submissionKey: crypto.randomUUID(),
  locale: 'fr',
  name: 'Client essai',
  contact: 'client@example.test',
  message: 'Demande de test',
  ...overrides,
})

export function artworkFile(paddingBytes) {
  return { name: 'plan.pdf', mimeType: 'application/pdf', buffer: createPdf(paddingBytes) }
}

export async function sendQuote(api, fields, attachment) {
  const multipart = attachment ? { ...fields, attachments: attachment } : fields
  const response = await api.post('/forms/quote', {
    headers: await formHeaders(api, 'quote'),
    multipart,
  })
  if (response.status() !== 201) throw new Error(`quote failed with ${response.status()}`)
  return (await response.json()).reference
}

export async function findQuote(staff, reference) {
  const query = `where[reference][equals]=${reference}&depth=0&locale=fr`
  const { docs } = await (await staff.get(`/api/quote-requests?${query}`)).json()
  return docs[0]
}

export async function readCustomer(admin, id) {
  return (await admin.get(`/api/customers/${id}?depth=0`)).json()
}

export async function removeCustomers(admin, emails) {
  const failures = []
  for (const email of emails) {
    const query = `where[email][equals]=${encodeURIComponent(email)}&depth=0`
    const { docs } = await (await admin.get(`/api/customers?${query}`)).json()
    for (const customer of docs) {
      const quotes = await admin.get(`/api/quote-requests?where[customer][equals]=${customer.id}`)
      for (const quote of (await quotes.json()).docs) {
        const removed = await admin.delete(`/api/quote-requests/${quote.id}`)
        if (!removed.ok()) failures.push(`quote ${quote.id}: ${removed.status()}`)
      }
      const removed = await admin.delete(`/api/customers/${customer.id}`)
      if (!removed.ok()) failures.push(`customer ${customer.id}: ${removed.status()}`)
    }
  }
  return failures
}

export async function removeQuotes(admin, ids) {
  const failures = []
  for (const id of ids) {
    const removed = await admin.delete(`/api/quote-requests/${id}`)
    if (!removed.ok()) failures.push(`quote ${id}: ${removed.status()}`)
  }
  return failures
}

export function assertCleanedUp(failures) {
  if (failures.length > 0) throw new Error(`Cleanup failed: ${failures.join(', ')}`)
}
