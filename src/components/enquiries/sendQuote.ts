import { z } from 'zod'
import { protectedPost } from '@/components/forms/protectedPost'
import {
  QUOTE_ERROR_CODES,
  QUOTE_FIELDS,
  type QuoteResponse,
} from '@/domains/enquiries/quoteSchema'

const responseSchema = z.union([
  z.object({ reference: z.string() }),
  z.object({
    errors: z.array(z.object({ field: z.enum(QUOTE_FIELDS), code: z.enum(QUOTE_ERROR_CODES) })),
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
