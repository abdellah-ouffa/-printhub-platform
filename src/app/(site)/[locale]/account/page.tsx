import Link from 'next/link'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection, sitePath } from '@/config/routes'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'

export const metadata = { title: 'PrintHub', robots: { index: false } }

export default async function AccountPage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale)
  const { account, common } = messagesFor(locale)
  return (
    <SiteShell locale={locale} paths={pathsForSection('account')}>
      <main id="content" className="message-page">
        <p className="caps">{account.kicker}</p>
        <h1>{account.title}</h1>
        <p>{account.text}</p>
        <Link className="btn btn--ink" href={sitePath(locale, 'quote')}>
          {common.askQuote}
        </Link>
      </main>
    </SiteShell>
  )
}
