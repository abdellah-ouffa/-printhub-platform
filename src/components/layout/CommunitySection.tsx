import type { Locale } from '@/config/locales'
import { SOCIAL_NETWORK_NAMES } from '@/domains/content/socialNetworks'
import { messagesFor } from '@/messages'
import { NewsletterForm } from '../community/NewsletterForm'
import { InkDots } from '../InkDots'
import { SocialIcon, type SocialLink } from './SocialIcon'

export function CommunitySection({
  locale,
  socialLinks,
}: {
  locale: Locale
  socialLinks: SocialLink[]
}) {
  const { common, newsletter } = messagesFor(locale)
  return (
    <section className="community" aria-labelledby="community-title">
      <div className="wrap community__grid">
        <div className="community__news">
          <p className="caps">
            <InkDots />
            {newsletter.kicker}
          </p>
          <h2 id="community-title">
            {newsletter.title} <em>{newsletter.accent}</em>
          </h2>
          <p className="community__lead">{newsletter.lead}</p>
          <NewsletterForm locale={locale} text={newsletter} />
        </div>
        {socialLinks.length > 0 && (
          <div className="community__social">
            <h3>{common.followUs}</h3>
            <p>{common.followText}</p>
            <ul className="social" role="list">
              {socialLinks.map(({ network, url }) => (
                <li key={url}>
                  <a className="social__link" href={url} rel="noopener">
                    <SocialIcon network={network} />
                    <span>{SOCIAL_NETWORK_NAMES[network]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
