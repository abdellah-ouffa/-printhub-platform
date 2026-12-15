import { z } from 'zod'
import { LOCALES } from '@/config/locales'
import { preferredDateProblem } from './preferredDate'

export const DEADLINES = ['flexible', 'two-weeks', 'one-month', 'specific'] as const
export const MAX_ATTACHMENTS = 5
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
export const ATTACHMENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

const EMAIL_OR_PHONE = /^([^\s@]+@[^\s@]+\.[^\s@]{2,}|\+?[\d\s().-]{8,24})$/
const FORM_CONTROLS = new Set(['website', 'attachments'])

const optionalId = z
  .union([z.literal(''), z.coerce.number().int().positive()])
  .optional()
  .transform((value) => (typeof value === 'number' ? value : null))

const optionalText = (max: number) => z.string().trim().max(max).default('')

const WHOLE_NUMBER = /^\d{1,16}$/

export function readQuantity(value: string | undefined): number | null | 'invalid' {
  const text = value?.trim() ?? ''
  if (text === '') return null
  const quantity = WHOLE_NUMBER.test(text) ? Number(text) : Number.NaN
  return Number.isSafeInteger(quantity) && quantity >= 1 ? quantity : 'invalid'
}

const quantityField = z
  .string()
  .max(32)
  .optional()
  .transform((value, context) => {
    const quantity = readQuantity(value)
    if (quantity !== 'invalid') return quantity
    context.addIssue({ code: 'custom', params: { quote: 'invalid-quantity' } })
    return z.NEVER
  })

const preferredDateField = z
  .string()
  .max(32)
  .optional()
  .transform((value) => value?.trim() || null)

const sharedFields = {
  submissionKey: z.uuid(),
  locale: z.enum(LOCALES),
  service: optionalId,
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().max(160).regex(EMAIL_OR_PHONE),
}

const absent = z.never().optional()

export const contactSchema = z.object({
  ...sharedFields,
  kind: z.literal('contact'),
  message: z.string().trim().min(1).max(4000),
  category: absent,
  image: absent,
  dimensions: absent,
  deadline: absent,
  quantity: absent,
  preferredDate: absent,
})

export const quoteSchema = z
  .object({
    ...sharedFields,
    kind: z.literal('quote'),
    category: optionalId,
    image: optionalId,
    dimensions: optionalText(200),
    quantity: quantityField,
    deadline: z.enum(DEADLINES).default('flexible'),
    preferredDate: preferredDateField,
    message: optionalText(4000),
  })
  .superRefine(({ deadline, preferredDate }, context) => {
    if (deadline !== 'specific') {
      if (preferredDate !== null) context.addIssue({ code: 'custom', path: ['deadline'] })
      return
    }
    const problem = preferredDate === null ? 'date-required' : preferredDateProblem(preferredDate)
    if (problem) {
      context.addIssue({ code: 'custom', path: ['preferredDate'], params: { quote: problem } })
    }
  })

export const enquirySchema = z.discriminatedUnion('kind', [contactSchema, quoteSchema])

export type ContactInput = z.infer<typeof contactSchema>
export type QuoteInput = z.infer<typeof quoteSchema>
export type EnquiryInput = z.infer<typeof enquirySchema>
export const QUOTE_FIELDS = [
  'name',
  'contact',
  'message',
  'attachments',
  'category',
  'quantity',
  'preferredDate',
  'form',
] as const
export const QUOTE_ERROR_CODES = [
  'required',
  'invalid-contact',
  'message-required',
  'attachment-type',
  'attachment-size',
  'attachment-count',
  'product-mismatch',
  'invalid-quantity',
  'date-required',
  'invalid-date',
  'past-date',
  'invalid-form',
  'too-many-requests',
  'server-error',
] as const

export type QuoteField = (typeof QUOTE_FIELDS)[number]
export type QuoteErrorCode = (typeof QUOTE_ERROR_CODES)[number]
export type QuoteError = { field: QuoteField; code: QuoteErrorCode }
export type QuoteResponse = { reference: string } | { errors: QuoteError[] }

export function enquiryFields(form: FormData): Record<string, FormDataEntryValue> {
  const fields: Record<string, FormDataEntryValue> = {}
  for (const [key, value] of form.entries()) {
    if (!FORM_CONTROLS.has(key)) fields[key] = value
  }
  return fields
}

function isQuoteErrorCode(value: unknown): value is QuoteErrorCode {
  return QUOTE_ERROR_CODES.some((code) => code === value)
}

function quoteIssue(issue: z.core.$ZodIssue): QuoteError | null {
  const field = issue.path[0]
  const code: unknown = issue.code === 'custom' ? issue.params?.quote : undefined
  if (field !== 'quantity' && field !== 'preferredDate') return null
  return isQuoteErrorCode(code) ? { field, code } : null
}

export function toQuoteErrors(error: z.ZodError): QuoteError[] {
  const errors: QuoteError[] = []
  const fields = new Set<PropertyKey | undefined>()
  for (const issue of error.issues) {
    const specific = quoteIssue(issue)
    if (specific) errors.push(specific)
    else if (issue.path[0] === 'message' && issue.code === 'too_small') fields.add('empty-message')
    else fields.add(issue.path[0])
  }
  const general: QuoteError[] = []
  if (fields.delete('name')) general.push({ field: 'name', code: 'required' })
  if (fields.delete('contact')) general.push({ field: 'contact', code: 'invalid-contact' })
  if (fields.delete('empty-message')) general.push({ field: 'message', code: 'message-required' })
  const ordered = [...general, ...errors]
  if (fields.size > 0) ordered.push({ field: 'form', code: 'invalid-form' })
  return ordered
}
