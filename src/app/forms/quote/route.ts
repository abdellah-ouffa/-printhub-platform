import { ValidationError } from 'payload'
import { currentCustomer } from '@/domains/customers/session'
import { readAttachments } from '@/domains/enquiries/attachments'
import {
  readFormSubmission,
  rejectionHeaders,
  rejectionStatus,
  screenSubmission,
  type Accepted,
  type FormRejection,
} from '@/domains/enquiries/publicFormGuard'
import {
  enquiryFields,
  enquirySchema,
  toQuoteErrors,
  type QuoteError,
  type QuoteErrorCode,
  type QuoteResponse,
} from '@/domains/enquiries/quoteSchema'
import { submitEnquiry } from '@/domains/enquiries/submitQuote'
import { createGate, GateClosedError } from '@/domains/protection/gate'
import { BODY_LIMITS } from '@/domains/protection/rules'

const uploads = createGate({ concurrent: 4, queued: 16, waitMs: 30_000 })

const REJECTION_ERRORS: Record<FormRejection, QuoteError> = {
  'foreign-origin': { field: 'form', code: 'invalid-form' },
  'length-required': { field: 'form', code: 'invalid-form' },
  'too-large': { field: 'attachments', code: 'attachment-size' },
  'renew-token': { field: 'form', code: 'invalid-form' },
  'too-many-requests': { field: 'form', code: 'too-many-requests' },
  unavailable: { field: 'form', code: 'server-error' },
  'invalid-form': { field: 'form', code: 'invalid-form' },
}

function respond(body: QuoteResponse, status: number, headers = {}): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } })
}

function reject(status: number, ...errors: QuoteError[]): Response {
  return respond({ errors }, status)
}

function refuse(rejection: FormRejection): Response {
  return respond(
    { errors: [REJECTION_ERRORS[rejection]] },
    rejectionStatus(rejection),
    rejectionHeaders(rejection),
  )
}

function isRejectedArtwork(error: unknown): boolean {
  return (
    error instanceof ValidationError && error.data.errors.some((problem) => problem.path === 'file')
  )
}

async function save(request: Request, accepted: Accepted<FormData>): Promise<Response> {
  const input = enquirySchema.safeParse(enquiryFields(accepted.body))
  if (!input.success) return reject(422, ...toQuoteErrors(input.error))
  const files = await readAttachments(accepted.body.getAll('attachments'))
  if ('code' in files) return reject(422, { field: 'attachments', code: files.code })
  const claimProblem = await accepted.claim(input.data.submissionKey)
  if (claimProblem) return refuse(claimProblem)

  const { payload } = accepted
  try {
    const customer = await currentCustomer(payload, request.headers)
    const reference = await submitEnquiry(
      payload,
      input.data,
      files.attachments,
      customer?.id ?? null,
    )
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

const BUSY: QuoteErrorCode = 'server-error'

export async function POST(request: Request): Promise<Response> {
  const screened = await screenSubmission(request, 'quote', BODY_LIMITS.quote)
  if (typeof screened === 'string') return refuse(screened)
  try {
    return await uploads(async () => {
      const accepted = await readFormSubmission(request, screened)
      if (typeof accepted === 'string') return refuse(accepted)
      return save(request, accepted)
    })
  } catch (error) {
    if (error instanceof GateClosedError) return reject(503, { field: 'form', code: BUSY })
    throw error
  }
}
