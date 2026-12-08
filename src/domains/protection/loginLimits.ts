import {
  APIError,
  AuthenticationError,
  Forbidden,
  type CollectionAfterLoginHook,
  type CollectionBeforeOperationHook,
  type PayloadRequest,
} from 'payload'
import { clientId } from './clientAddress'
import { issueDeviceCookie, knownDevice } from './deviceCookie'
import { LOGIN_RULES } from './rules'
import { pseudonym } from './secrets'
import { logSecurityEvent, type SecurityEvent } from './securityLog'
import { clearLimit, consumeLimit, ProtectionUnavailableError, type LimitRule } from './store'

const MAX_PASSWORD_LENGTH = 128
const MAX_EMAIL_LENGTH = 254

export type LoginFormContext = { loginForm?: { deviceCookie?: string } }

type Check = { bucket: string; rule: LimitRule; name: string }

function normalizedEmail(data: unknown): string | null {
  const email = (data as { email?: unknown } | undefined)?.email
  if (typeof email !== 'string') return null
  const normalized = email.trim().toLowerCase()
  return normalized && normalized.length <= MAX_EMAIL_LENGTH ? normalized : null
}

function accountBucket(scope: string, collection: string, email: string): string {
  return `${scope}:account:${collection}:${pseudonym('account', `${collection}\n${email}`)}`
}

function routeOf(req: PayloadRequest): string {
  return req.url ? new URL(req.url, 'http://local').pathname : 'local'
}

function refuse(req: PayloadRequest, event: SecurityEvent, client: string, rule?: string): never {
  logSecurityEvent(req.payload, event, { route: routeOf(req), client, rule })
  if (event === 'protection-unavailable') throw new APIError('Service unavailable', 503, null, true)
  if (event === 'rate-limited') throw new APIError('Too many attempts', 429, null, true)
  throw new Forbidden(req.t)
}

async function enforce(req: PayloadRequest, client: string, checks: Check[]): Promise<void> {
  for (const { bucket, rule, name } of checks) {
    let allowed: boolean
    try {
      allowed = (await consumeLimit(req.payload, bucket, rule)).allowed
    } catch (error) {
      if (!(error instanceof ProtectionUnavailableError)) throw error
      return refuse(req, 'protection-unavailable', client)
    }
    if (!allowed) refuse(req, 'rate-limited', client, name)
  }
}

async function guardLogin(req: PayloadRequest, collection: string, data: unknown) {
  const client = clientId(req.headers)
  const fromLoginForm = Boolean((req.context as LoginFormContext).loginForm)
  if (collection === 'customers' && !fromLoginForm) refuse(req, 'native-login-refused', client)
  const email = normalizedEmail(data)
  if (!email) return
  const password = (data as { password?: unknown }).password
  if (typeof password === 'string' && password.length > MAX_PASSWORD_LENGTH) {
    throw new AuthenticationError(req.t)
  }
  const device = knownDevice(req.headers.get('cookie'), collection, email)
  await enforce(req, client, [
    { bucket: `login:address:${client}`, rule: LOGIN_RULES.address, name: 'login:address' },
    device
      ? { bucket: `login:device:${device}`, rule: LOGIN_RULES.device, name: 'login:device' }
      : {
          bucket: accountBucket('login', collection, email),
          rule: LOGIN_RULES.account,
          name: 'login:account',
        },
  ])
}

async function guardRecovery(req: PayloadRequest, collection: string, data: unknown) {
  const client = clientId(req.headers)
  if (collection === 'customers') refuse(req, 'recovery-refused', client)
  const email = normalizedEmail(data)
  const checks: Check[] = [
    {
      bucket: `recovery:address:${client}`,
      rule: LOGIN_RULES.recoveryAddress,
      name: 'recovery:address',
    },
  ]
  if (email) {
    checks.push({
      bucket: accountBucket('recovery', collection, email),
      rule: LOGIN_RULES.recoveryAccount,
      name: 'recovery:account',
    })
  }
  await enforce(req, client, checks)
}

export const limitAuthentication: CollectionBeforeOperationHook = async ({
  args,
  collection,
  operation,
  req,
}) => {
  if (operation === 'login') await guardLogin(req, collection.slug, args.data)
  if (operation === 'forgotPassword' || operation === 'resetPassword') {
    await guardRecovery(req, collection.slug, args.data)
  }
  return args
}

export const rememberDevice: CollectionAfterLoginHook = async ({ collection, req, user }) => {
  const email = normalizedEmail(user)
  if (!email) return user
  await clearLimit(req.payload, accountBucket('login', collection.slug, email)).catch(
    () => undefined,
  )
  const cookie = issueDeviceCookie(collection.slug, email)
  const loginForm = (req.context as LoginFormContext).loginForm
  if (loginForm) loginForm.deviceCookie = cookie
  const headers = req.responseHeaders ?? new Headers()
  headers.append('Set-Cookie', cookie)
  req.responseHeaders = headers
  return user
}
