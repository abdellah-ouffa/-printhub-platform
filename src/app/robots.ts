import type { MetadataRoute } from 'next'
import { env } from '@/config/env'
import { absoluteUrl } from '@/domains/seo/structuredData'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  if (env.SHOW_DEMO_CONTENT) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/preview', '/forms'] },
    sitemap: absoluteUrl('/sitemap.xml'),
    host: absoluteUrl('/'),
  }
}
