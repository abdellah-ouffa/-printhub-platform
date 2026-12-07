import type { Metadata } from 'next'
import { env } from '@/config/env'
import type { Locale } from '@/config/locales'
import type { LocalizedPaths } from '@/config/routes'
import type { ImageView } from '@/domains/media/imageView'
import { DEFAULT_SHARE_IMAGE } from '@/domains/seo/structuredData'

const MAX_DESCRIPTION = 160
const OPEN_GRAPH_LOCALES: Record<Locale, string> = { fr: 'fr_MA', ar: 'ar_MA', en: 'en_US' }

type PageDescription = {
  locale: Locale
  paths: LocalizedPaths
  title: string
  description: string
  image?: ImageView | null
  type?: 'website' | 'article'
}

export function shortDescription(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= MAX_DESCRIPTION) return clean
  const cut = clean.slice(0, MAX_DESCRIPTION - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 80))}…`
}

export function pageMetadata({
  locale,
  paths,
  title,
  description,
  image,
  type = 'website',
}: PageDescription): Metadata {
  const summary = shortDescription(description)
  const share = image
    ? { url: image.src, alt: image.alt }
    : { url: DEFAULT_SHARE_IMAGE, width: 1200, height: 630, alt: 'PrintHub' }
  return {
    metadataBase: new URL(env.SERVER_URL),
    title,
    description: summary,
    alternates: { canonical: paths[locale], languages: { ...paths, 'x-default': paths.fr } },
    robots: env.SHOW_DEMO_CONTENT ? { index: false, follow: false } : undefined,
    openGraph: {
      type,
      title,
      description: summary,
      url: paths[locale],
      locale: OPEN_GRAPH_LOCALES[locale],
      siteName: 'PrintHub',
      images: [share],
    },
    twitter: { card: 'summary_large_image', title, description: summary, images: [share.url] },
  }
}
