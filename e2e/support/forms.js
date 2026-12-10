import { execFileSync } from 'node:child_process'
import { disposableProject } from './disposable.js'

const MINIMUM_AGE_MS = 1300

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function formToken(api, purpose, { ripe = true } = {}) {
  const response = await api.get(`/forms/token?purpose=${purpose}`)
  const { token } = await response.json()
  if (ripe) await wait(MINIMUM_AGE_MS)
  return token
}

export async function formHeaders(api, purpose) {
  return { 'x-form-token': await formToken(api, purpose) }
}

export function testDatabaseContainer() {
  return `${disposableProject()}-database-1`
}

export function resetProtection() {
  execFileSync(
    'docker',
    [
      'exec',
      testDatabaseContainer(),
      'psql',
      '-q',
      '-U',
      'printhub_owner',
      '-d',
      'printhub',
      '-c',
      'DELETE FROM security_rate_limits; DELETE FROM security_form_tokens;',
    ],
    { stdio: 'ignore' },
  )
}
