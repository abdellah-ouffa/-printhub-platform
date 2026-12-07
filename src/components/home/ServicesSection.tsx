import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { ServiceEntry } from '@/domains/catalog/serviceEntries'
import type { HomepageView } from '@/domains/content/homepageQuery'
import { messagesFor } from '@/messages'
import { Icon } from '../Icon'
import { ServiceIndex } from '../services/ServiceIndex'
import { SectionTitle } from './SectionTitle'

type ServicesSectionProps = {
  locale: Locale
  heading: HomepageView['services']
  services: ServiceEntry[]
}

export function ServicesSection({ locale, heading, services }: ServicesSectionProps) {
  const { common, services: text } = messagesFor(locale)
  if (services.length === 0) return null
  return (
    <section className="section" id="services" aria-labelledby="services-title">
      <div className="wrap">
        <div className="sec-head">
          <p className="caps">{heading.kicker}</p>
          <h2 id="services-title">
            <SectionTitle heading={heading} />
          </h2>
          <Link className="aside textlink" href={sitePath(locale, 'quote')}>
            {text.describe} <Icon name="arrow" />
          </Link>
        </div>
        <ServiceIndex
          locale={locale}
          services={services}
          text={text}
          quote={{ href: sitePath(locale, 'quote'), label: common.askQuote }}
          titleLevel="h3"
        />
      </div>
    </section>
  )
}
