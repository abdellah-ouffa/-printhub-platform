import type { Locale } from '@/config/locales'
import { listCategories, listServices } from '@/domains/catalog/queries'
import type { Heading } from '@/domains/content/homepageQuery'
import { getBusiness } from '@/domains/content/settingsQuery'
import { messagesFor } from '@/messages'
import { SectionTitle } from '../home/SectionTitle'
import { QuoteForm } from './QuoteForm'
import { telephoneLink } from './telephoneLink'

type QuoteSectionProps = {
  locale: Locale
  heading: Heading
  headingLevel?: 'h1' | 'h2'
  initialService?: number | null
  initialCategory?: number | null
  initialImage?: number | null
}

export async function QuoteSection({
  locale,
  heading,
  headingLevel: Title = 'h2',
  initialService = null,
  initialCategory = null,
  initialImage = null,
}: QuoteSectionProps) {
  const { quote, contact } = messagesFor(locale)
  const [services, categories, business] = await Promise.all([
    listServices(locale),
    listCategories(locale),
    getBusiness(locale),
  ])
  return (
    <section className="quote" id="quote" aria-labelledby="quote-title">
      <div className="wrap quote__grid">
        <div className="quote__intro">
          <p className="caps">{heading.kicker}</p>
          <Title id="quote-title">
            <SectionTitle heading={heading} />
          </Title>
          <p>{heading.intro}</p>
          <div className="alt">
            {business.phones.map(({ label, number }) => (
              <a key={number} href={telephoneLink(number)}>
                <span>{label || contact.phone}</span>
                <span dir="ltr">{number}</span>
              </a>
            ))}
            <a href={`mailto:${business.email}`}>
              <span>{contact.email}</span>
              <span dir="ltr">{business.email}</span>
            </a>
          </div>
        </div>
        <QuoteForm
          locale={locale}
          text={quote}
          services={services.map(({ id, title, summary, image }) => ({
            id,
            title,
            summary,
            thumbnail: image?.thumbnail ?? null,
          }))}
          categories={categories.map(({ id, title, serviceId, cover, presentations }) => ({
            id,
            title,
            serviceId,
            thumbnail: cover?.thumbnail ?? null,
            presentations,
          }))}
          initialService={initialService}
          initialCategory={initialCategory}
          initialImage={initialImage}
        />
      </div>
    </section>
  )
}
