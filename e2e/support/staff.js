import { readFileSync } from 'node:fs'
import path from 'node:path'
import { request } from '@playwright/test'

const environmentFile = path.resolve(
  process.env.PRINTHUB_ENV_FILE || path.resolve(import.meta.dirname, '../../.env'),
)
const environment = Object.fromEntries(
  readFileSync(environmentFile, 'utf8')
    .split('\n')
    .filter((line) => line.includes('='))
    .map((line) => line.trim().split(/=(.*)/s).slice(0, 2)),
)

export const BASE_URL = environment.SERVER_URL
export const MAILPIT_URL = `http://localhost:${environment.MAILPIT_PORT || '3125'}`
export const ALLOWED_ALERT_RECIPIENTS = (environment.EMAIL_ALLOWED_RECIPIENTS || '').split(',')

export function credentialsFor(role) {
  return {
    email: environment[`DEMO_${role.toUpperCase()}_EMAIL`],
    password: environment.DEMO_STAFF_PASSWORD,
  }
}

export function visitorApi(baseURL = BASE_URL) {
  return request.newContext({ baseURL, extraHTTPHeaders: { Origin: BASE_URL } })
}

export async function staffApi(role, baseURL = BASE_URL) {
  const api = await visitorApi(baseURL)
  const response = await api.post('/api/users/login', { data: credentialsFor(role) })
  if (!response.ok()) throw new Error(`${role} login failed with ${response.status()}`)
  return api
}

export async function logInToAdmin(page, role) {
  const { email, password } = credentialsFor(role)
  await page.goto('/admin/login')
  await page.locator('input[name="email"]').fill(email)
  await page.locator('input[name="password"]').fill(password)
  await page.locator('button[type="submit"]').click()
  await page.waitForURL(/\/admin(\/)?$/)
}

export const uniqueName = (label) => `${label} ${Date.now().toString(36)}`

export async function firstMediaId(api) {
  const { docs } = await (await api.get('/api/media?limit=1&depth=0')).json()
  return docs[0].id
}
