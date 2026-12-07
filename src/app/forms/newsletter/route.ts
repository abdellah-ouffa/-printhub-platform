import config from '@payload-config'
import { getPayload } from 'payload'
import { newsletterSchema } from '@/domains/community/communitySchemas'
import { rejectPublicForm } from '@/domains/enquiries/publicFormGuard'

export async function POST(request: Request): Promise<Response> {
  const rejection = rejectPublicForm(request)
  if (rejection) return Response.json({ error: rejection }, { status: 403 })
  const input = newsletterSchema.safeParse(await request.json().catch(() => null))
  if (!input.success) return Response.json({ error: 'invalid-form' }, { status: 422 })

  const payload = await getPayload({ config })
  const { email, locale } = input.data
  const { totalDocs } = await payload.count({
    collection: 'newsletter-subscribers',
    where: { email: { equals: email } },
  })
  if (totalDocs === 0) {
    await payload.create({
      collection: 'newsletter-subscribers',
      data: { email, locale, consentedAt: new Date().toISOString() },
    })
  }
  return Response.json({ status: 'saved' }, { status: 201 })
}
