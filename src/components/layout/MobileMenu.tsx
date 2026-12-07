'use client'

import Link from 'next/link'
import { useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react'
import type { Locale } from '@/config/locales'
import { sitePath, type LocalizedPaths } from '@/config/routes'
import { SOCIAL_NETWORK_NAMES } from '@/domains/content/socialNetworks'
import type { MenuFamily } from '@/domains/navigation/productMenuQuery'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'
import { MobileProducts } from '../navigation/MobileProducts'
import { LanguageLinks } from './LanguageLinks'
import { Logo } from './Logo'
import { SocialIcon, type SocialLink } from './SocialIcon'

const CLOSE_MS = 320

export type MobileMenuHandle = { open: () => void }
type ItemStyle = CSSProperties & { '--i': number }
type MobileMenuProps = {
  ref: Ref<MobileMenuHandle>
  locale: Locale
  paths: LocalizedPaths
  text: Pick<Messages, 'common' | 'nav'>
  links: { href: string; label: string }[]
  socialLinks: SocialLink[]
  families: MenuFamily[]
}

export function MobileMenu({
  ref,
  locale,
  paths,
  text,
  links,
  socialLinks,
  families,
}: MobileMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [isClosing, setIsClosing] = useState(false)
  const { common, nav } = text

  useImperativeHandle(ref, () => ({
    open: () => {
      const root = document.documentElement
      root.style.setProperty('--menu-origin-y', `${window.scrollY + window.innerHeight / 2}px`)
      root.classList.add('menu-open')
      dialog.current?.showModal()
    },
  }))

  const finishClosing = () => {
    document.documentElement.classList.remove('menu-open', 'menu-closing')
    setIsClosing(false)
  }

  const close = () => {
    if (isClosing) return
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setIsClosing(true)
    document.documentElement.classList.add('menu-closing')
    window.setTimeout(() => dialog.current?.close(), isReduced ? 0 : CLOSE_MS)
  }

  const closeForNavigation = () => dialog.current?.close()

  return (
    <dialog
      ref={dialog}
      id="site-menu"
      className={`menu${isClosing ? ' is-closing' : ''}`}
      aria-label={nav.menu}
      onClose={finishClosing}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => event.target === dialog.current && close()}
    >
      <div className="menu__panel">
        <div className="menu__top">
          <Logo locale={locale} label={common.home} className="logo menu__brand" />
          <button className="menu__close" type="button" aria-label={nav.closeMenu} onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <nav className="menu__nav" aria-label={nav.label}>
          <ol className="menu__list" role="list">
            {links.map(({ href, label }, index) => {
              const style: ItemStyle = { '--i': index }
              return (
                <li key={href} style={style}>
                  <Link className="menu__link" href={href} onClick={closeForNavigation}>
                    <span className="menu__num" dir="ltr">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="menu__label">{label}</span>
                    <Icon name="arrow" />
                  </Link>
                </li>
              )
            })}
          </ol>
        </nav>
        <MobileProducts families={families} label={nav.products} onNavigate={closeForNavigation} />
        <div className="menu__actions">
          <Link
            className="btn btn--ink btn--lg menu__cta"
            href={sitePath(locale, 'quote')}
            onClick={closeForNavigation}
          >
            {common.askQuote}
          </Link>
          <Link
            className="btn btn--line btn--lg menu__account"
            href={sitePath(locale, 'account')}
            onClick={closeForNavigation}
          >
            <Icon name="user" />
            <span>{common.account}</span>
          </Link>
        </div>
        <div className="menu__group">
          <p className="menu__heading caps">{common.language}</p>
          <LanguageLinks
            locale={locale}
            paths={paths}
            className="menu__lang"
            label={common.language}
          />
        </div>
        {socialLinks.length > 0 && (
          <div className="menu__group">
            <p className="menu__heading caps">{common.followUs}</p>
            <ul className="menu__social" role="list">
              {socialLinks.map(({ network, url }) => (
                <li key={url}>
                  <a
                    className="menu__social-link"
                    href={url}
                    aria-label={SOCIAL_NETWORK_NAMES[network]}
                    rel="noopener"
                  >
                    <SocialIcon network={network} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </dialog>
  )
}
