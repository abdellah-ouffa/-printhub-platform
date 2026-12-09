import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { checkSignup } from '@/domains/customers/customerSchemas'
import {
  authorizeUrl,
  readAttempt,
  readIdentity,
  startAttempt,
  type GoogleSettings,
} from '@/domains/customers/google'

const signup = (changes: Record<string, unknown> = {}) =>
  checkSignup({
    accountType: 'person',
    company: '',
    name: 'Salma Idrissi',
    email: 'Salma@Example.ma',
    phone: '',
    password: 'imprimerie2026',
    terms: true,
    newsletter: false,
    website: '',
    locale: 'fr',
    ...changes,
  })

const fieldsOf = (changes: Record<string, unknown>) => {
  const result = signup(changes)
  return result.success ? [] : result.fields
}

describe('customer sign-up rules', () => {
  it('accepts a complete sign-up and normalises the email', () => {
    const result = signup()
    expect(result.success && result.data.email).toBe('salma@example.ma')
  })

  it('needs a long password with a letter and a number', () => {
    expect(fieldsOf({ password: 'court1' })).toEqual(['password'])
    expect(fieldsOf({ password: 'seulementdeslettres' })).toEqual(['password'])
    expect(fieldsOf({ password: 'كلمةسرطويلة٢٠٢٦' })).toEqual([])
  })

  it('needs a company name for companies only', () => {
    expect(fieldsOf({ accountType: 'company' })).toEqual(['company'])
    expect(fieldsOf({ accountType: 'company', company: 'Atlas Café' })).toEqual([])
    expect(fieldsOf({ accountType: 'company', name: '', terms: false })).toEqual([
      'company',
      'name',
      'terms',
    ])
  })

  it('checks the phone, the agreement and the hidden trap', () => {
    expect(fieldsOf({ phone: 'abc' })).toEqual(['phone'])
    expect(fieldsOf({ phone: '+212 6 12 34 56 78' })).toEqual([])
    expect(fieldsOf({ terms: false })).toEqual(['terms'])
    expect(signup({ website: 'spam.example' }).success).toBe(false)
  })
})

const settings: GoogleSettings = {
  clientId: 'client-123.apps.googleusercontent.com',
  clientSecret: 'secret',
  redirectUri: 'http://localhost:3000/auth/google/callback',
}
const NOW = Date.parse('2026-12-07T12:00:00Z')
const token = (claims: Record<string, unknown>) =>
  `header.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`
const claims = (changes: Record<string, unknown> = {}) => ({
  iss: 'https://accounts.google.com',
  aud: settings.clientId,
  exp: NOW / 1000 + 300,
  sub: '1098765',
  email: 'Client@Gmail.com',
  email_verified: true,
  nonce: 'expected-nonce',
  name: 'Client Atlas',
  ...changes,
})
const identity = (changes?: Record<string, unknown>) =>
  readIdentity(token(claims(changes)), {
    clientId: settings.clientId,
    nonce: 'expected-nonce',
    now: NOW,
  })

describe('Google sign-in', () => {
  it('sends visitors to Google with a PKCE challenge, state and nonce', () => {
    const attempt = startAttempt('ar')
    const url = new URL(authorizeUrl(settings, attempt))
    expect(url.origin).toBe('https://accounts.google.com')
    expect(url.searchParams.get('state')).toBe(attempt.state)
    expect(url.searchParams.get('nonce')).toBe(attempt.nonce)
    expect(url.searchParams.get('code_challenge')).toBe(
      createHash('sha256').update(attempt.verifier).digest('base64url'),
    )
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('scope')).toBe('openid email profile')
  })

  it('keeps an attempt only when it is intact', () => {
    const attempt = startAttempt('fr')
    const stored = Buffer.from(JSON.stringify(attempt)).toString('base64url')
    expect(readAttempt(stored)).toEqual(attempt)
    expect(readAttempt('not-a-cookie')).toBeNull()
    expect(readAttempt(undefined)).toBeNull()
  })

  it('accepts a verified Google identity for this site', () => {
    expect(identity()).toEqual({
      subject: '1098765',
      email: 'client@gmail.com',
      name: 'Client Atlas',
    })
  })

  it('refuses identities meant for another site, expired, replayed or unverified', () => {
    expect(identity({ aud: 'another-client' })).toBeNull()
    expect(identity({ iss: 'https://evil.example' })).toBeNull()
    expect(identity({ exp: NOW / 1000 - 1 })).toBeNull()
    expect(identity({ nonce: 'other-nonce' })).toBeNull()
    expect(identity({ email_verified: false })).toBeNull()
    expect(
      readIdentity('garbage', { clientId: settings.clientId, nonce: 'x', now: NOW }),
    ).toBeNull()
  })
})
