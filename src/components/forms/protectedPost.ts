import {
  FORM_TOKEN_HEADER,
  FORM_TOKEN_MAX_AGE_MS,
  FORM_TOKEN_MIN_AGE_MS,
  FORM_TOKEN_RENEW_HEADER,
  type FormPurpose,
} from '@/domains/protection/formTokenProtocol'

type Issued = { token: string; receivedAt: number }

const FRESHNESS_MARGIN_MS = 10 * 60 * 1000
const pending = new Map<FormPurpose, Promise<Issued | null>>()

async function requestToken(purpose: FormPurpose): Promise<Issued | null> {
  try {
    const response = await fetch(`/forms/token?purpose=${purpose}`, { cache: 'no-store' })
    if (!response.ok) return null
    const { token } = (await response.json()) as { token?: unknown }
    return typeof token === 'string' ? { token, receivedAt: Date.now() } : null
  } catch {
    return null
  }
}

export function prepareForm(purpose: FormPurpose): void {
  if (!pending.has(purpose)) pending.set(purpose, requestToken(purpose))
}

function isFresh(issued: Issued | null): issued is Issued {
  return (
    issued !== null && Date.now() - issued.receivedAt < FORM_TOKEN_MAX_AGE_MS - FRESHNESS_MARGIN_MS
  )
}

async function takeToken(purpose: FormPurpose): Promise<string> {
  prepareForm(purpose)
  let issued = (await pending.get(purpose)) ?? null
  pending.delete(purpose)
  if (!isFresh(issued)) issued = await requestToken(purpose)
  if (!issued) return ''
  const wait = issued.receivedAt + FORM_TOKEN_MIN_AGE_MS - Date.now()
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  return issued.token
}

async function send(purpose: FormPurpose, path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers)
  headers.set(FORM_TOKEN_HEADER, await takeToken(purpose))
  return fetch(path, { ...init, method: 'POST', headers })
}

export async function protectedPost(
  purpose: FormPurpose,
  path: string,
  init: RequestInit,
): Promise<Response> {
  const response = await send(purpose, path, init)
  if (!response.headers.has(FORM_TOKEN_RENEW_HEADER)) return response
  return send(purpose, path, init)
}

export function protectedJson(
  purpose: FormPurpose,
  path: string,
  body: Record<string, unknown>,
): Promise<Response> {
  return protectedPost(purpose, path, {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
