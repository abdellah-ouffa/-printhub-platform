export const FORM_PURPOSES = ['signup', 'login', 'quote', 'review', 'newsletter'] as const
export type FormPurpose = (typeof FORM_PURPOSES)[number]

export const FORM_TOKEN_HEADER = 'x-form-token'
export const FORM_TOKEN_RENEW_HEADER = 'x-form-token-renew'
export const FORM_TOKEN_MIN_AGE_MS = 1200
export const FORM_TOKEN_MAX_AGE_MS = 2 * 60 * 60 * 1000

export function isFormPurpose(value: unknown): value is FormPurpose {
  return FORM_PURPOSES.includes(value as FormPurpose)
}
