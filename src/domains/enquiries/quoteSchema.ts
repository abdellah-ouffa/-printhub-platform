import { z } from 'zod'
import { LOCALES } from '@/config/locales'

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
})

export const quoteSchema = z.object({
  ...sharedFields,
  kind: z.literal('quote'),
  category: optionalId,
  image: optionalId,
  dimensions: optionalText(200),
  deadline: z.enum(DEADLINES).default('flexible'),
  message: optionalText(4000),
})

export const enquirySchema = z.discriminatedUnion('kind', [contactSchema, quoteSchema])

export type ContactInput = z.infer<typeof contactSchema>
export type QuoteInput = z.infer<typeof quoteSchema>
export type EnquiryInput = z.infer<typeof enquirySchema>
export type QuoteField = 'name' | 'contact' | 'message' | 'attachments' | 'form'
export type QuoteErrorCode =
  | 'required'
  | 'invalid-contact'
  | 'message-required'
  | 'attachment-type'
  | 'attachment-size'
  | 'attachment-count'
  | 'invalid-form'
  | 'too-many-requests'
  | 'server-error'

export type QuoteError = { field: QuoteField; code: QuoteErrorCode }
export type QuoteResponse = { reference: string } | { errors: QuoteError[] }

export function enquiryFields(form: FormData): Record<string, FormDataEntryValue> {
  const fields: Record<string, FormDataEntryValue> = {}
  for (const [key, value] of form.entries()) {
    if (!FORM_CONTROLS.has(key)) fields[key] = value
  }
  return fields
}

export function toQuoteErrors(error: z.ZodError): QuoteError[] {
  const fields = new Set(
    error.issues.map((issue) =>
      issue.path[0] === 'message' && issue.code === 'too_small' ? 'empty-message' : issue.path[0],
    ),
  )
  const errors: QuoteError[] = []
  if (fields.delete('name')) errors.push({ field: 'name', code: 'required' })
  if (fields.delete('contact')) errors.push({ field: 'contact', code: 'invalid-contact' })
  if (fields.delete('empty-message')) errors.push({ field: 'message', code: 'message-required' })
  if (fields.size > 0) errors.push({ field: 'form', code: 'invalid-form' })
  return errors
}
