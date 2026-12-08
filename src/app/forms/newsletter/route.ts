import { newsletterSchema } from '@/domains/community/communitySchemas'
import { subscribeToNewsletter } from '@/domains/customers/accounts'
import { acceptJson, rejectionResponse as refuse } from '@/domains/enquiries/publicFormGuard'

export async function POST(request: Request): Promise<Response> {
  const accepted = await acceptJson(request, 'newsletter')
  if (typeof accepted === 'string') return refuse(accepted)
  const input = newsletterSchema.safeParse(accepted.body)
  if (!input.success) return refuse('invalid-form')
  const claimProblem = await accepted.claim()
  if (claimProblem) return refuse(claimProblem)

  await subscribeToNewsletter(accepted.payload, input.data.email, input.data.locale)
  return Response.json(
    { status: 'saved' },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  )
}
