import { execFileSync } from 'node:child_process'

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

const WORKING_PROJECT = 'printhub'

export function testDatabaseContainer() {
  const project = process.env.PRINTHUB_COMPOSE_PROJECT
  if (!project || project === WORKING_PROJECT) {
    throw new Error(
      'Set PRINTHUB_COMPOSE_PROJECT to a disposable test stack. Tests never touch the working site.',
    )
  }
  return `${project}-database-1`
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
