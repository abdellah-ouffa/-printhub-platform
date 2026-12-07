import config from '@payload-config'
import { getPayload, ValidationError } from 'payload'
import { readAttachments } from '@/domains/enquiries/attachments'
import { rejectPublicForm } from '@/domains/enquiries/publicFormGuard'
import {
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  quoteSchema,
  toQuoteErrors,
  type QuoteError,
  type QuoteResponse,
} from '@/domains/enquiries/quoteSchema'
import { submitQuote } from '@/domains/enquiries/submitQuote'

const MAX_REQUEST_BYTES = (MAX_ATTACHMENTS + 1) * MAX_ATTACHMENT_BYTES

function respond(body: QuoteResponse, status: number): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

function reject(status: number, ...errors: QuoteError[]): Response {
  return respond({ errors }, status)
}

function isRejectedArtwork(error: unknown): boolean {
  return (
    error instanceof ValidationError && error.data.errors.some((problem) => problem.path === 'file')
  )
}

export async function POST(request: Request): Promise<Response> {
  const rejection = rejectPublicForm(request)
  if (rejection === 'too-many-requests') return reject(429, { field: 'form', code: rejection })
  if (rejection) return reject(403, { field: 'form', code: 'invalid-form' })

  const length = Number(request.headers.get('content-length'))
  if (!length || length > MAX_REQUEST_BYTES) {
    return reject(413, { field: 'attachments', code: 'attachment-size' })
  }

  const form = await request.formData().catch(() => null)
  if (!form) return reject(400, { field: 'form', code: 'invalid-form' })
  const input = quoteSchema.safeParse(Object.fromEntries(form))
  if (!input.success) return reject(422, ...toQuoteErrors(input.error))

  const files = await readAttachments(form.getAll('attachments'))
  if ('code' in files) return reject(422, { field: 'attachments', code: files.code })

  const payload = await getPayload({ config })
  try {
    const reference = await submitQuote(payload, input.data, files.attachments)
    return respond({ reference }, 201)
  } catch (error) {
    if (isRejectedArtwork(error)) {
      return reject(422, { field: 'attachments', code: 'attachment-type' })
    }
    payload.logger.error({
      event: 'quote-submission-failed',
      reason: error instanceof Error ? error.name : 'unknown',
    })
    return reject(500, { field: 'form', code: 'server-error' })
  }
}
