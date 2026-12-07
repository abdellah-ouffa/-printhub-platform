import config from '@payload-config'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { z } from 'zod'
import { LOCALES, type Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import { isStaffRequest } from '@/domains/identity/viewer'

const SECTION_OF = { categories: 'catalogue', services: 'services', articles: 'news' } as const

const previewSchema = z.object({
  collection: z.string(),
  id: z.coerce.number().int().positive().optional().catch(undefined),
  locale: z.enum(LOCALES).catch('fr'),
})

const pageCollection = z.enum(['categories', 'services', 'articles'])

async function previewPath(collection: string, id: number | undefined, locale: Locale) {
  const page = pageCollection.safeParse(collection)
  if (!page.success || id === undefined) return sitePath(locale)
  const payload = await getPayload({ config })
  const doc = await payload.findByID({
    collection: page.data,
    id,
    locale,
    draft: true,
    depth: 0,
    select: { slug: true },
    disableErrors: true,
  })
  return sitePath(locale, SECTION_OF[page.data], doc?.slug ?? undefined)
}

export async function GET(request: Request): Promise<Response> {
  if (!(await isStaffRequest(request.headers))) {
    return Response.json({ error: 'staff-only' }, { status: 403 })
  }
  const query = previewSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!query.success) return Response.json({ error: 'invalid-preview' }, { status: 400 })
  const { collection, id, locale } = query.data
  const path = await previewPath(collection, id, locale)
  const preview = await draftMode()
  preview.enable()
  redirect(path)
}
