'use client'

import Link from 'next/link'
import { useRef } from 'react'
import type { Locale } from '@/config/locales'
import { sitePath, type LocalizedPaths } from '@/config/routes'
import type { MenuFamily } from '@/domains/navigation/productMenuQuery'
import type { SearchEntry } from '@/domains/search/matchSearch'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'
import { ProductMenu } from '../navigation/ProductMenu'
import { SiteSearch } from '../search/SiteSearch'
import { LanguageLinks } from './LanguageLinks'
import { Logo } from './Logo'
import { MobileMenu, type MobileMenuHandle } from './MobileMenu'
import type { SocialLink } from './SocialIcon'
import { useHeaderVisibility } from './useHeaderVisibility'

type SiteHeaderProps = {
  locale: Locale
  paths: LocalizedPaths
  text: Pick<Messages, 'common' | 'nav' | 'search'>
  searchIndex: SearchEntry[]
  socialLinks: SocialLink[]
  families: MenuFamily[]
}

export function SiteHeader({
  locale,
  paths,
  text,
  searchIndex,
  socialLinks,
  families,
}: SiteHeaderProps) {
  const header = useRef<HTMLElement>(null)
  const menu = useRef<MobileMenuHandle>(null)
  const { isHidden, isScrolled, reveal } = useHeaderVisibility(header)
  const { common, nav } = text
  const links = [
    { href: sitePath(locale, 'services'), label: nav.services },
    { href: sitePath(locale, 'catalogue'), label: nav.catalogue },
    { href: sitePath(locale, 'news'), label: nav.news },
    { href: sitePath(locale, 'contact'), label: nav.contact },
  ]
  const nextLocale: Locale = locale === 'ar' ? 'fr' : 'ar'
  const classes = ['header', isHidden && 'is-hidden', isScrolled && 'is-scrolled']

  return (
    <>
      <header ref={header} className={classes.filter(Boolean).join(' ')} onFocus={reveal}>
        <div className="wrap">
          <Logo locale={locale} label={common.home} />
          <SiteSearch
            entries={searchIndex}
            text={text.search}
            quoteHref={sitePath(locale, 'quote')}
            catalogueHref={sitePath(locale, 'catalogue')}
          />
          <nav className="nav" aria-label={nav.label}>
            {links.map(({ href, label }) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <LanguageLinks locale={locale} paths={paths} className="lang" label={common.language} />
          <Link
            className="account-link"
            href={sitePath(locale, 'account')}
            aria-label={common.accountLabel}
          >
            <Icon name="user" />
            <span>{common.account}</span>
          </Link>
          <Link className="btn btn--ink" href={sitePath(locale, 'quote')}>
            {common.askQuote}
          </Link>
          <div className="header__mobile">
            <a href={paths[nextLocale]} hrefLang={nextLocale} lang={nextLocale}>
              {nextLocale === 'ar' ? 'عربي' : 'FR'}
            </a>
            <Link className="is-ink" href={sitePath(locale, 'quote')}>
              {common.quoteShort}
            </Link>
            <Link
              className="account-icon"
              href={sitePath(locale, 'account')}
              aria-label={common.accountLabel}
            >
              <Icon name="user" />
            </Link>
            <button
              type="button"
              aria-label={nav.openMenu}
              aria-haspopup="dialog"
              aria-controls="site-menu"
              onClick={() => menu.current?.open()}
            >
              <Icon name="menu" />
            </button>
          </div>
        </div>
      </header>
      {families.length > 0 && (
        <ProductMenu
          families={families}
          text={{
            label: nav.products,
            previous: nav.previousProducts,
            next: nav.nextProducts,
          }}
        />
      )}
      <MobileMenu
        ref={menu}
        locale={locale}
        paths={paths}
        text={text}
        links={links}
        socialLinks={socialLinks}
        families={families}
      />
    </>
  )
}
