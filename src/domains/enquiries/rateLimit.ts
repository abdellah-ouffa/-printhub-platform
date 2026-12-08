import type { Payload } from 'payload'
import type { FormPurpose } from '@/domains/protection/formTokens'
import { SUBMISSION_RULES } from '@/domains/protection/rules'
import { consumeLimit } from '@/domains/protection/store'

export type LimitedPurpose = Exclude<FormPurpose, 'login'>

export async function isSubmissionAllowed(
  payload: Payload,
  purpose: LimitedPurpose,
  client: string,
): Promise<boolean> {
  const { allowed } = await consumeLimit(
    payload,
    `submit:${purpose}:${client}`,
    SUBMISSION_RULES[purpose],
  )
  return allowed
}
