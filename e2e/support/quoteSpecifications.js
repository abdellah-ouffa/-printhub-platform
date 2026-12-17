import { formHeaders } from './forms.js'
import { sql } from './rowLocks.js'

export const fields = (overrides = {}) => ({
  kind: 'quote',
  submissionKey: crypto.randomUUID(),
  locale: 'fr',
  name: 'Client spécifications',
  contact: 'specifications@example.test',
  ...overrides,
})

export function casablancaDate(offsetDays) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Casablanca',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  const [year, month, day] = parts.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day + offsetDays))
  return date.toISOString().slice(0, 10)
}

export async function submit(api, multipart) {
  return api.post('/forms/quote', { headers: await formHeaders(api, 'quote'), multipart })
}

export async function savedByKey(admin, submissionKey) {
  const query = `where[submissionKey][equals]=${submissionKey}&depth=0`
  return (await (await admin.get(`/api/quote-requests?${query}`)).json()).docs
}

export async function catalogue(admin) {
  const category = (
    await (
      await admin.get('/api/categories?where[slug][equals]=paper-bags&locale=fr&depth=0')
    ).json()
  ).docs[0]
  const services = (await (await admin.get('/api/services?depth=0&limit=50')).json()).docs
  const other = services.find((service) => service.id !== category.service)
  return { category, service: category.service, other: other.id }
}

export function columns(id) {
  return sql(
    `SELECT coalesce(quantity::text, 'NULL') || '|' || coalesce(preferred_date, 'NULL') || '|' || coalesce(deadline::text, 'NULL') || '|' || coalesce(service_id::text, 'NULL') || '|' || coalesce(category_id::text, 'NULL') FROM quote_requests WHERE id = ${id}`,
  )
}
