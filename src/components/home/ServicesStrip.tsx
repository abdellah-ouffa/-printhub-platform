import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { ServiceCard } from '@/domains/catalog/queries'
import { messagesFor } from '@/messages'
import { serviceNumeral } from './serviceNumeral'

const STRIP_SIZE = 6

type StripService = Pick<ServiceCard, 'id' | 'slug' | 'title'>

export function ServicesStrip({ locale, services }: { locale: Locale; services: StripService[] }) {
  if (services.length === 0) return null
  return (
    <nav className="strip" aria-label={messagesFor(locale).nav.services}>
      <div className="wrap">
        {services.slice(0, STRIP_SIZE).map((service, index) => (
          <Link key={service.id} href={sitePath(locale, 'services', service.slug)}>
            <b>{serviceNumeral(index, locale)}</b>
            {service.title}
          </Link>
        ))}
      </div>
    </nav>
  )
}
