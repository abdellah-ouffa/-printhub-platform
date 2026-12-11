import { z } from 'zod'
import { protectedPost } from '@/components/forms/protectedPost'
import type { QuoteResponse } from '@/domains/enquiries/quoteSchema'

const responseSchema = z.union([
  z.object({ reference: z.string() }),
  z.object({
    errors: z.array(
      z.object({
        field: z.enum(['name', 'contact', 'message', 'attachments', 'form']),
        code: z.enum([
          'required',
          'invalid-contact',
          'message-required',
          'attachment-type',
          'attachment-size',
          'attachment-count',
          'invalid-form',
          'too-many-requests',
          'server-error',
        ]),
      }),
    ),
  }),
])

const UNAVAILABLE: QuoteResponse = { errors: [{ field: 'form', code: 'server-error' }] }

export async function sendQuote(data: FormData): Promise<QuoteResponse> {
  try {
    const response = await protectedPost('quote', '/forms/quote', { body: data })
    const parsed = responseSchema.safeParse(await response.json())
    return parsed.success ? parsed.data : UNAVAILABLE
  } catch {
    return UNAVAILABLE
  }
}
