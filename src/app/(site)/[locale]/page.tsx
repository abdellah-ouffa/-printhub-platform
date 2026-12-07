import type { Metadata } from 'next'
import { Fragment, type ReactNode } from 'react'
import { CampaignCarousel } from '@/components/campaigns/CampaignCarousel'
import { ClientsSection } from '@/components/clients/ClientsSection'
import { ContactSection } from '@/components/content/ContactSection'
import { QuoteSection } from '@/components/enquiries/QuoteSection'
import { CatalogueSection } from '@/components/home/CatalogueSection'
import { Hero } from '@/components/home/Hero'
import { MethodSection } from '@/components/home/MethodSection'
import { OffersSection } from '@/components/offers/OffersSection'
import { NewsSection } from '@/components/home/NewsSection'
import { ServicesSection } from '@/components/home/ServicesSection'
import { ServicesStrip } from '@/components/home/ServicesStrip'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection } from '@/config/routes'
import { listActiveCampaigns } from '@/domains/campaigns/queries'
import { listCategories } from '@/domains/catalog/queries'
import { listServiceEntries } from '@/domains/catalog/serviceEntries'
import { listClientLogos } from '@/domains/clients/queries'
import { listReleasedArticles } from '@/domains/content/articleQueries'
import { getHomepage } from '@/domains/content/homepageQuery'
import { listActiveOffers } from '@/domains/offers/queries'
import type { HomepageSection } from '@/domains/content/homepageSections'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from './pageLocale'
import { pageMetadata } from './pageMetadata'
import { StructuredData } from '@/components/seo/StructuredData'
import { localBusiness, website } from '@/domains/seo/structuredData'
import { getBusiness } from '@/domains/content/settingsQuery'

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  return pageMetadata({ locale, paths: pathsForSection(), ...messagesFor(locale).meta })
}

export default async function HomePage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale)
  const text = messagesFor(locale)
  const [home, campaigns, services, categories, offers, clients, articles, business] =
    await Promise.all([
      getHomepage(locale),
      listActiveCampaigns(locale),
      listServiceEntries(locale),
      listCategories(locale),
      listActiveOffers(locale),
      listClientLogos(locale),
      listReleasedArticles(locale),
      getBusiness(locale),
    ])
  const sections: Record<HomepageSection, ReactNode> = {
    campaigns: campaigns.length > 0 && (
      <CampaignCarousel slides={campaigns} text={text.campaigns} />
    ),
    services: <ServicesSection locale={locale} heading={home.services} services={services} />,
    catalogue: (
      <CatalogueSection locale={locale} heading={home.catalogue} categories={categories} />
    ),
    offers: <OffersSection locale={locale} heading={home.offers} offers={offers} />,
    clients: clients.length > 0 && (
      <ClientsSection logos={clients} heading={home.clients} text={text.clients} />
    ),
    method: <MethodSection locale={locale} method={home.method} />,
    news: <NewsSection locale={locale} heading={home.news} articles={articles} />,
    quote: <QuoteSection locale={locale} heading={home.quote} />,
    contact: <ContactSection locale={locale} heading={home.contact} />,
  }
  return (
    <SiteShell locale={locale} paths={pathsForSection()}>
      <main id="content">
        <StructuredData data={[localBusiness(locale, business), website(locale)]} />
        <Hero locale={locale} hero={home.hero} />
        <ServicesStrip locale={locale} services={services} />
        {home.sections.map((section) => (
          <Fragment key={section}>{sections[section]}</Fragment>
        ))}
      </main>
    </SiteShell>
  )
}
