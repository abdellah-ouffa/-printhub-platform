import type { Metadata } from 'next'
import { z } from 'zod'
import { QuoteSection } from '@/components/enquiries/QuoteSection'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection } from '@/config/routes'
import { getHomepage } from '@/domains/content/homepageQuery'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'
import { pageMetadata } from '../pageMetadata'

const optionalId = z.coerce.number().int().positive().nullable().catch(null)
const selectionSchema = z.object({ service: optionalId, category: optionalId, image: optionalId })

type QuotePageProps = LocaleParams & {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  return pageMetadata({ locale, paths: pathsForSection('quote'), ...messagesFor(locale).seo.quote })
}

export default async function QuotePage({ params, searchParams }: QuotePageProps) {
  const locale = requireLocale((await params).locale)
  const { service, category, image } = selectionSchema.parse(await searchParams)
  const home = await getHomepage(locale)
  return (
    <SiteShell locale={locale} paths={pathsForSection('quote')}>
      <main id="content">
        <QuoteSection
          key={`${service}-${category}-${image}`}
          locale={locale}
          heading={home.quote}
          headingLevel="h1"
          initialService={service}
          initialCategory={category}
          initialImage={image}
        />
      </main>
    </SiteShell>
  )
}
