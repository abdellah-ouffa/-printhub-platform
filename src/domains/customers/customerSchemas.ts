import { z } from 'zod'
import { LOCALES } from '@/config/locales'

export const PASSWORD_RULES = {
  length: (password: string) => password.length >= 10,
  mix: (password: string) => /\p{L}/u.test(password) && /\p{N}/u.test(password),
} as const

export type PasswordRule = keyof typeof PASSWORD_RULES

const PHONE = /^\+?[\d\s().-]{8,24}$/

const email = z.email().max(160).toLowerCase()

export const signupSchema = z
  .object({
    accountType: z.enum(['person', 'company']),
    company: z.string().trim().max(160).default(''),
    name: z.string().trim().min(2).max(120),
    email,
    phone: z
      .string()
      .trim()
      .max(32)
      .refine((phone) => phone === '' || PHONE.test(phone))
      .default(''),
    password: z
      .string()
      .max(128)
      .refine((password) => Object.values(PASSWORD_RULES).every((rule) => rule(password))),
    terms: z.literal(true),
    newsletter: z.boolean().default(false),
    locale: z.enum(LOCALES),
    website: z.literal('').default(''),
  })
  .refine((input) => input.accountType === 'person' || input.company.length >= 2, {
    path: ['company'],
  })

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) })

export type SignupInput = z.infer<typeof signupSchema>
export type SignupField = 'company' | 'name' | 'email' | 'phone' | 'password' | 'terms'

const SIGNUP_FIELDS: readonly SignupField[] = [
  'company',
  'name',
  'email',
  'phone',
  'password',
  'terms',
]

function invalidFields(error: z.ZodError | null, isCompanyMissing: boolean): SignupField[] {
  const paths = new Set(error?.issues.map((issue) => String(issue.path[0])))
  if (isCompanyMissing) paths.add('company')
  return SIGNUP_FIELDS.filter((field) => paths.has(field))
}

export function checkSignup(
  raw: unknown,
): { success: true; data: SignupInput } | { success: false; fields: SignupField[] } {
  const result = signupSchema.safeParse(raw)
  const draft = (raw ?? {}) as { accountType?: unknown; company?: unknown }
  const company = typeof draft.company === 'string' ? draft.company.trim() : ''
  const isCompanyMissing = draft.accountType === 'company' && company.length < 2
  if (result.success) return { success: true, data: result.data }
  return { success: false, fields: invalidFields(result.error, isCompanyMissing) }
}

export type AccountError =
  'invalid-form' | 'email-taken' | 'invalid-credentials' | 'too-many-requests' | 'server-error'

export type AccountResponse =
  { status: 'signed-in' } | { error: AccountError; fields?: SignupField[] }
