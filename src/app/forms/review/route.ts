import { reviewSchema } from '@/domains/community/communitySchemas'
import { acceptJson, rejectionResponse as refuse } from '@/domains/enquiries/publicFormGuard'

export async function POST(request: Request): Promise<Response> {
  const accepted = await acceptJson(request, 'review')
  if (typeof accepted === 'string') return refuse(accepted)
  const input = reviewSchema.safeParse(accepted.body)
  if (!input.success) return refuse('invalid-form')
  const claimProblem = await accepted.claim()
  if (claimProblem) return refuse(claimProblem)

  const { name, rating, comment, locale } = input.data
  await accepted.payload.create({
    collection: 'reviews',
    data: { name, rating, comment, locale, moderation: 'pending' },
  })
  return Response.json(
    { status: 'saved' },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  )
}
