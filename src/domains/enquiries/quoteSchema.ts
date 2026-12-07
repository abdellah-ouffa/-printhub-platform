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

const optionalId = z
  .union([z.literal(''), z.coerce.number().int().positive()])
  .optional()
  .transform((value) => (typeof value === 'number' ? value : null))

const optionalText = (max: number) => z.string().trim().max(max).default('')

export const quoteSchema = z.object({
  submissionKey: z.uuid(),
  locale: z.enum(LOCALES),
  service: optionalId,
  category: optionalId,
  image: optionalId,
  dimensions: optionalText(200),
  deadline: z.enum(DEADLINES).default('flexible'),
  name: z.string().trim().min(2).max(120),
  contact: z.string().trim().max(160).regex(EMAIL_OR_PHONE),
  message: optionalText(4000),
})

export type QuoteInput = z.infer<typeof quoteSchema>
export type QuoteField = 'name' | 'contact' | 'attachments' | 'form'
export type QuoteErrorCode =
  | 'required'
  | 'invalid-contact'
  | 'attachment-type'
  | 'attachment-size'
  | 'attachment-count'
  | 'invalid-form'
  | 'too-many-requests'
  | 'server-error'

export type QuoteError = { field: QuoteField; code: QuoteErrorCode }
export type QuoteResponse = { reference: string } | { errors: QuoteError[] }

export function toQuoteErrors(error: z.ZodError): QuoteError[] {
  const fields = new Set(error.issues.map((issue) => issue.path[0]))
  const errors: QuoteError[] = []
  if (fields.delete('name')) errors.push({ field: 'name', code: 'required' })
  if (fields.delete('contact')) errors.push({ field: 'contact', code: 'invalid-contact' })
  if (fields.size > 0) errors.push({ field: 'form', code: 'invalid-form' })
  return errors
}
