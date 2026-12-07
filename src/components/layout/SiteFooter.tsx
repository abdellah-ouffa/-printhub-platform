import Link from 'next/link'
import { LOCALES, LOCALE_NAMES, type Locale } from '@/config/locales'
import { sitePath, type LocalizedPaths } from '@/config/routes'
import type { ServiceCard } from '@/domains/catalog/queries'
import { messagesFor } from '@/messages'

const MAX_SERVICES = 6

type SiteFooterProps = {
  locale: Locale
  paths: LocalizedPaths
  tagline: string
  services: ServiceCard[]
}

export function SiteFooter({ locale, paths, tagline, services }: SiteFooterProps) {
  const { common, nav, footer } = messagesFor(locale)
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          <div className="footer__brand">
            <img
              className="footer__seal"
              src="/brand/printhub-logo-engraved-colour-720.webp"
              srcSet="/brand/printhub-logo-engraved-colour-480.webp 508w, /brand/printhub-logo-engraved-colour-720.webp 764w, /brand/printhub-logo-engraved-colour-960.webp 1018w"
              sizes="(max-width: 760px) 254px, 318px"
              width={318}
              height={118}
              loading="lazy"
              alt="PrintHub"
            />
            <p>{tagline}</p>
          </div>
          <div className="footer__col">
            <h2>{nav.services}</h2>
            <ul>
              {services.slice(0, MAX_SERVICES).map((service) => (
                <li key={service.id}>
                  <Link href={sitePath(locale, 'services', service.slug)}>{service.title}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="footer__col">
            <h2>{footer.company}</h2>
            <ul>
              <li>
                <Link href={sitePath(locale, 'catalogue')}>{nav.catalogue}</Link>
              </li>
              <li>
                <Link href={sitePath(locale, 'news')}>{nav.news}</Link>
              </li>
              <li>
                <Link href={sitePath(locale, 'quote')}>{common.askQuote}</Link>
              </li>
              <li>
                <Link href={sitePath(locale, 'contact')}>{nav.contact}</Link>
              </li>
            </ul>
          </div>
          <div className="footer__col">
            <h2>{common.language}</h2>
            <ul>
              {LOCALES.map((target) => (
                <li key={target}>
                  <a
                    href={paths[target]}
                    lang={target}
                    hrefLang={target}
                    aria-current={target === locale ? 'true' : undefined}
                  >
                    {LOCALE_NAMES[target].full}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer__base">
          <span>© {new Date().getFullYear()} PrintHub</span>
        </div>
      </div>
    </footer>
  )
}
