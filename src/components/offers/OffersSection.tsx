import Link from 'next/link'
import type { CSSProperties } from 'react'
import { BUSINESS_TIME_ZONE, type Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { Heading } from '@/domains/content/homepageQuery'
import type { OfferCard } from '@/domains/offers/queries'
import { messagesFor } from '@/messages'
import { fill } from '@/messages/fill'
import { SectionTitle } from '../home/SectionTitle'
import { Icon } from '../Icon'
import { Picture } from '../Picture'

type BackdropStyle = CSSProperties & { '--backdrop': string }
type OffersSectionProps = { locale: Locale; heading: Heading; offers: OfferCard[] }

function currentYear(): string {
  return new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: BUSINESS_TIME_ZONE }).format(
    new Date(),
  )
}

const backdrop = (url: string): BackdropStyle => ({ '--backdrop': `url("${url}")` })

function withYear(heading: Heading, year: string): Heading {
  const put = (value: string) => value.replaceAll('{year}', year)
  return {
    kicker: put(heading.kicker),
    title: put(heading.title),
    accent: put(heading.accent),
    titleEnd: put(heading.titleEnd),
    intro: put(heading.intro),
  }
}

export function OffersSection({ locale, heading, offers }: OffersSectionProps) {
  const { offers: text } = messagesFor(locale)
  if (offers.length === 0) return null
  const source = heading.title ? heading : { ...heading, ...text.heading }
  const shown = withYear(source, currentYear())
  const dateFormat = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: BUSINESS_TIME_ZONE,
  })
  return (
    <section className="section offers" id="offers" aria-labelledby="offers-title">
      <div className="wrap">
        <div className="sec-head">
          <p className="caps">{shown.kicker}</p>
          <h2 id="offers-title">
            <SectionTitle heading={shown} />
          </h2>
          <Link className="aside textlink" href={sitePath(locale, 'quote')}>
            {text.ask} <Icon name="arrow" />
          </Link>
        </div>
        {shown.intro && <p className="offers__intro">{shown.intro}</p>}
        <ul className="offers__grid" role="list">
          {offers.map((offer) => (
            <li key={offer.id}>
              <Link className="offer" href={offer.href}>
                <span className="offer__img" style={backdrop(offer.image.thumbnail)}>
                  <Picture image={offer.image} sizes="(max-width: 760px) 80vw, 25vw" />
                </span>
                <span className="offer__body">
                  {offer.badge && <span className="offer__badge">{offer.badge}</span>}
                  <h3 className="offer__title">{offer.title}</h3>
                  {offer.description && <span className="offer__text">{offer.description}</span>}
                  {offer.conditions && (
                    <span className="offer__conditions">{offer.conditions}</span>
                  )}
                  {offer.endsAt && (
                    <span className="offer__until">
                      {fill(text.until, { date: dateFormat.format(new Date(offer.endsAt)) })}
                    </span>
                  )}
                  <span className="offer__foot">
                    <span className="offer__price">{offer.price ?? text.onRequest}</span>
                    <span className="card-go">
                      <Icon name="arrow" />
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
