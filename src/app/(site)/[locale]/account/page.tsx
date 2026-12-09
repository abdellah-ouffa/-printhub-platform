import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import { AccessPanel } from '@/components/account/AccessPanel'
import { AccountDashboard } from '@/components/account/AccountDashboard'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection, sitePath } from '@/config/routes'
import { listCustomerRequests } from '@/domains/customers/customerRequests'
import { googleSettings } from '@/domains/customers/google'
import { currentCustomer } from '@/domains/customers/session'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'

type AccountPageProps = LocaleParams & {
  searchParams: Promise<{ mode?: string; google?: string; welcome?: string }>
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { account } = messagesFor(requireLocale((await params).locale))
  return { title: `${account.kicker} — PrintHub`, robots: { index: false, follow: false } }
}

export default async function AccountPage({ params, searchParams }: AccountPageProps) {
  const locale = requireLocale((await params).locale)
  const query = await searchParams
  const { account } = messagesFor(locale)
  const payload = await getPayload({ config })
  const customer = await currentCustomer(payload, await headers())
  const accountPath = sitePath(locale, 'account')

  return (
    <SiteShell locale={locale} paths={pathsForSection('account')}>
      <main id="content" className="signup">
        {customer ? (
          <AccountDashboard
            locale={locale}
            text={account}
            customer={customer}
            requests={await listCustomerRequests(payload, customer.id, locale)}
            isWelcome={Boolean(query.welcome)}
          />
        ) : (
          <AccessPanel
            locale={locale}
            text={account}
            accountPath={accountPath}
            googleHref={googleSettings() ? `/auth/google?locale=${locale}` : null}
            hasGoogleFailed={query.google === 'failed'}
            initialMode={query.mode === 'login' ? 'login' : 'signup'}
          />
        )}
      </main>
    </SiteShell>
  )
}
