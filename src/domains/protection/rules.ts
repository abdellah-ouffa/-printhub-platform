import { MAX_ATTACHMENTS, MAX_ATTACHMENT_BYTES } from '@/domains/enquiries/quoteSchema'
import type { FormPurpose } from './formTokens'
import type { LimitRule } from './store'

const MINUTE = 60
const HOUR = 60 * MINUTE

export const SUBMISSION_RULES: Record<Exclude<FormPurpose, 'login'>, LimitRule> = {
  signup: { limit: 6, windowSeconds: HOUR },
  quote: { limit: 10, windowSeconds: HOUR },
  review: { limit: 5, windowSeconds: HOUR },
  newsletter: { limit: 10, windowSeconds: HOUR },
}

export const LOGIN_RULES = {
  address: { limit: 30, windowSeconds: 15 * MINUTE },
  account: { limit: 5, windowSeconds: 15 * MINUTE },
  device: { limit: 10, windowSeconds: 15 * MINUTE },
  recoveryAddress: { limit: 5, windowSeconds: HOUR },
  recoveryAccount: { limit: 3, windowSeconds: HOUR },
} satisfies Record<string, LimitRule>

export const BODY_LIMITS = {
  json: 16 * 1024,
  quote: (MAX_ATTACHMENTS + 1) * MAX_ATTACHMENT_BYTES,
} as const
