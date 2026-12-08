import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { CustomerRequest, RequestStatus } from '@/domains/customers/customerRequests'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import type { Customer } from '@/payload-types'
import { formatDate } from '../content/formatDate'
import { Icon } from '../Icon'
import { InkDots } from '../InkDots'
import { SignOutButton } from './SignOutButton'

type AccountDashboardProps = {
  locale: Locale
  text: Messages['account']
  customer: Customer
  requests: CustomerRequest[]
  isWelcome: boolean
}

const STEPS: readonly RequestStatus[] = ['new', 'in-progress', 'quoted', 'won']

function RequestCard({
  locale,
  text,
  request,
}: {
  locale: Locale
  text: Messages['account']['dashboard']
  request: CustomerRequest
}) {
  const current = STEPS.indexOf(request.status)
  return (
    <li className="request" data-status={request.status}>
      <div className="request__top">
        <span className="request__ref" dir="ltr">
          {request.reference}
        </span>
        <span className="request__chip">{text.statuses[request.status]}</span>
      </div>
      <h3 className="request__title">{request.subject ?? text.general}</h3>
      <p className="request__date">
        {fill(text.sentOn, { date: formatDate(request.createdAt, locale) })}
      </p>
      {current >= 0 && (
        <ol className="request__steps" aria-label={text.progress}>
          {STEPS.map((step, index) => (
            <li
              key={step}
              className={index <= current ? 'is-done' : undefined}
              aria-current={index === current ? 'step' : undefined}
            >
              <span>{text.statuses[step]}</span>
            </li>
          ))}
        </ol>
      )}
    </li>
  )
}

export function AccountDashboard({
  locale,
  text,
  customer,
  requests,
  isWelcome,
}: AccountDashboardProps) {
  const { dashboard } = text
  const firstName = customer.name.split(/\s+/)[0] ?? customer.name
  const quotePath = sitePath(locale, 'quote')
  const details = [
    customer.email,
    customer.phone,
    customer.accountType === 'company' ? customer.company : null,
  ].filter(Boolean)

  return (
    <div className="wrap signup__grid account">
      <aside className="signup__intro">
        <p className="caps">
          <InkDots />
          {text.kicker}
        </p>
        <h1>
          {dashboard.hello} <em>{firstName}.</em>
        </h1>
        <p className="signup__lead">{dashboard.lead}</p>
        <div className="account__details">
          <h2 className="caps">{dashboard.details}</h2>
          <ul role="list">
            {details.map((detail) => (
              <li key={detail} dir="auto">
                {detail}
              </li>
            ))}
          </ul>
        </div>
        <SignOutButton label={dashboard.signOut} accountPath={sitePath(locale, 'account')} />
      </aside>
      <section className="signup__card account__card" aria-labelledby="account-requests">
        {isWelcome && (
          <p className="account__welcome" role="status">
            <InkDots />
            {dashboard.welcome}
          </p>
        )}
        <div className="signup__head">
          <h2 id="account-requests">{dashboard.requests}</h2>
          <Link className="btn btn--ink" href={quotePath}>
            {dashboard.newRequest}
            <Icon name="arrow" />
          </Link>
        </div>
        {requests.length > 0 ? (
          <ol className="requests" role="list">
            {requests.map((request) => (
              <RequestCard key={request.id} locale={locale} text={dashboard} request={request} />
            ))}
          </ol>
        ) : (
          <div className="requests__empty">
            <InkDots />
            <h3>{dashboard.empty}</h3>
            <p>{dashboard.emptyText}</p>
            <Link className="textlink" href={quotePath}>
              {dashboard.newRequest}
              <Icon name="arrow" />
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}
