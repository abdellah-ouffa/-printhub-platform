import { execFileSync } from 'node:child_process'
import { request } from '@playwright/test'
import { testDatabaseContainer } from './forms.js'
import { MAILPIT_URL } from './staff.js'

export function mailpit() {
  return request.newContext({ baseURL: MAILPIT_URL })
}

export async function messagesAbout(catcher, reference) {
  const query = encodeURIComponent(`subject:"${reference}"`)
  const response = await catcher.get(`/api/v1/search?query=${query}&limit=50`)
  if (!response.ok()) throw new Error(`Mailpit search failed with ${response.status()}`)
  return (await response.json()).messages
}

export async function messagesTo(catcher, address) {
  const query = encodeURIComponent(`to:"${address}"`)
  const response = await catcher.get(`/api/v1/search?query=${query}&limit=50`)
  if (!response.ok()) throw new Error(`Mailpit search failed with ${response.status()}`)
  return (await response.json()).messages
}

export async function fullMessage(catcher, id) {
  const [message, headers, raw] = await Promise.all([
    catcher.get(`/api/v1/message/${id}`).then((response) => response.json()),
    catcher.get(`/api/v1/message/${id}/headers`).then((response) => response.json()),
    catcher.get(`/api/v1/message/${id}/raw`).then((response) => response.text()),
  ])
  return { message, headers, raw }
}

export function deliveryStates(quoteId) {
  const output = execFileSync(
    'docker',
    [
      'exec',
      testDatabaseContainer(),
      'psql',
      '-tA',
      '-U',
      'printhub_owner',
      '-d',
      'printhub',
      '-c',
      `SELECT d.recipient || ':' || d.status || ':' || coalesce(d.last_error, '')
       FROM notification_deliveries d JOIN notification_events e ON e.id = d.event_id
       WHERE e.event_key = 'enquiry-created:${Number(quoteId)}' ORDER BY d.recipient`,
    ],
    { encoding: 'utf8' },
  )
  return output.split('\n').filter(Boolean)
}

export function auditCount(quoteId) {
  const output = execFileSync(
    'docker',
    [
      'exec',
      testDatabaseContainer(),
      'psql',
      '-tA',
      '-U',
      'printhub_owner',
      '-d',
      'printhub',
      '-c',
      `SELECT count(*) FROM notification_audit a JOIN notification_events e ON e.id = a.event_id
       WHERE e.event_key = 'enquiry-created:${Number(quoteId)}'`,
    ],
    { encoding: 'utf8' },
  )
  return Number(output.trim())
}

export async function configureAlerts(admin, settings) {
  const response = await admin.post('/api/globals/notification-settings', { data: settings })
  if (!response.ok()) throw new Error(`alert settings failed with ${response.status()}`)
}
