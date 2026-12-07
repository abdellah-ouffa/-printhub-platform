import type { Metadata } from 'next'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { SiteShell } from '@/components/layout/SiteShell'
import { ServiceIndex } from '@/components/services/ServiceIndex'
import { pathsForSection, sitePath } from '@/config/routes'
import { listServiceEntries } from '@/domains/catalog/serviceEntries'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'
import { pageMetadata } from '../pageMetadata'
import { StructuredData } from '@/components/seo/StructuredData'
import { serviceList } from '@/domains/seo/structuredData'

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  return pageMetadata({
    locale,
    paths: pathsForSection('services'),
    ...messagesFor(locale).seo.services,
  })
}

export default async function ServicesPage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale)
  const { common, nav, services: text } = messagesFor(locale)
  const services = await listServiceEntries(locale)
  return (
    <SiteShell locale={locale} paths={pathsForSection('services')}>
      <main id="content" className="catalogue services-page">
        <StructuredData
          data={serviceList(
            services.map((service) => ({
              name: service.title,
              description: service.summary,
              path: service.href,
            })),
          )}
        />
        <div className="wrap">
          <Breadcrumb
            label={common.breadcrumb}
            crumbs={[{ label: common.home, href: sitePath(locale) }, { label: nav.services }]}
          />
          <div className="catalogue__head">
            <p className="caps">{nav.services}</p>
            <h1>{text.title}</h1>
            <p>{text.intro}</p>
          </div>
          {services.length === 0 && <p className="empty-state">{text.empty}</p>}
          {services.length > 0 && (
            <ServiceIndex
              locale={locale}
              services={services}
              text={text}
              quote={{ href: sitePath(locale, 'quote'), label: common.askQuote }}
              titleLevel="h2"
              isAboveFold
            />
          )}
        </div>
      </main>
    </SiteShell>
  )
}
