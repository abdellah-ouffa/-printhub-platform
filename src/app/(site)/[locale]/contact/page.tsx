import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactDetails } from '@/components/content/ContactDetails'
import { QuoteForm } from '@/components/enquiries/QuoteForm'
import { SectionTitle } from '@/components/home/SectionTitle'
import { InkDots } from '@/components/InkDots'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection, sitePath } from '@/config/routes'
import { listServices } from '@/domains/catalog/queries'
import { getHomepage } from '@/domains/content/homepageQuery'
import { getBusiness } from '@/domains/content/settingsQuery'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'
import { pageMetadata } from '../pageMetadata'
import { StructuredData } from '@/components/seo/StructuredData'
import { localBusiness } from '@/domains/seo/structuredData'

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  const { seo, meta } = messagesFor(locale)
  return pageMetadata({
    locale,
    paths: pathsForSection('contact'),
    title: seo.contact.title,
    description: meta.description,
  })
}

export default async function ContactPage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale)
  const { common, contact, contactForm, quote } = messagesFor(locale)
  const [home, business, services] = await Promise.all([
    getHomepage(locale),
    getBusiness(locale),
    listServices(locale),
  ])
  const heading = home.contact
  return (
    <SiteShell locale={locale} paths={pathsForSection('contact')}>
      <main id="content">
        <StructuredData data={localBusiness(locale, business)} />
        <section className="contact" aria-labelledby="contact-title">
          <div className="wrap contact__grid">
            <div className="contact__intro">
              <p className="caps">
                <InkDots />
                {heading.kicker}
              </p>
              <h1 id="contact-title">
                <SectionTitle heading={heading} />
              </h1>
              <p>{heading.intro}</p>
              <p className="contact__quote">
                {contact.definedProject}{' '}
                <Link className="textlink" href={sitePath(locale, 'quote')}>
                  {common.askQuote}
                </Link>
              </p>
            </div>
            <QuoteForm
              locale={locale}
              text={{ ...quote, ...contactForm }}
              services={services.map(({ id, title }) => ({ id, title }))}
              isMessage
            />
          </div>
        </section>
        <section className="contact__reach" aria-label={heading.kicker}>
          <div className="wrap">
            <ContactDetails business={business} text={contact} />
          </div>
        </section>
      </main>
    </SiteShell>
  )
}
