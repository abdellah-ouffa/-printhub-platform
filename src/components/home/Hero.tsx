import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { HomepageView } from '@/domains/content/homepageQuery'
import { messagesFor } from '@/messages'
import { Icon } from '../Icon'
import { InkDots } from '../InkDots'
import { MotionFrame } from '../MotionFrame'
import { SectionTitle } from './SectionTitle'

export function Hero({ locale, hero }: { locale: Locale; hero: HomepageView['hero'] }) {
  const { common, catalogue } = messagesFor(locale)
  const { desktop, mobile } = hero
  return (
    <section className="hero" aria-labelledby="hero-title">
      {desktop && (
        <MotionFrame className="hero__art" region=".hero">
          <picture>
            {mobile && (
              <source
                media="(max-width: 760px)"
                srcSet={mobile.srcSet}
                sizes="100vw"
                width={mobile.width}
                height={mobile.height}
              />
            )}
            <img
              src={desktop.src}
              srcSet={desktop.srcSet}
              sizes="63vw"
              width={desktop.width}
              height={desktop.height}
              alt={desktop.alt}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </MotionFrame>
      )}
      <div className="wrap">
        <div className="hero__copy">
          <p className="hero__kicker caps">
            <InkDots />
            {hero.kicker}
          </p>
          <h1 id="hero-title">
            <SectionTitle heading={hero} />
          </h1>
          <p className="hero__lead">{hero.intro}</p>
          <div className="hero__actions">
            <Link className="btn btn--ink btn--lg" href={sitePath(locale, 'quote')}>
              {common.askQuote} <Icon name="arrow" />
            </Link>
            <Link className="textlink" href={sitePath(locale, 'catalogue')}>
              {catalogue.all}
            </Link>
          </div>
          <p className="hero__note">{hero.note}</p>
        </div>
      </div>
    </section>
  )
}
