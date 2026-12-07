import config from '@payload-config'
import { getPayload } from 'payload'
import { reviewSchema } from '@/domains/community/communitySchemas'
import { rejectPublicForm } from '@/domains/enquiries/publicFormGuard'

export async function POST(request: Request): Promise<Response> {
  const rejection = rejectPublicForm(request)
  if (rejection) return Response.json({ error: rejection }, { status: 403 })
  const input = reviewSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return Response.json({ error: 'invalid-form' }, { status: 422 })

  const payload = await getPayload({ config })
  const { name, rating, comment, locale } = input.data
  await payload.create({
    collection: 'reviews',
    data: { name, rating, comment, locale, moderation: 'pending' },
  })
  return Response.json({ status: 'saved' }, { status: 201 })
}
