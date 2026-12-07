import type { Locale } from '@/config/locales'
import type { Heading } from '@/domains/content/homepageQuery'
import { getBusiness } from '@/domains/content/settingsQuery'
import { messagesFor } from '@/messages'
import { SectionTitle } from '../home/SectionTitle'
import { ContactDetails } from './ContactDetails'

type ContactSectionProps = { locale: Locale; heading: Heading }

export async function ContactSection({ locale, heading }: ContactSectionProps) {
  const business = await getBusiness(locale)
  return (
    <section className="visit" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <div className="visit__head">
          <p className="caps">{heading.kicker}</p>
          <h2 id="contact-title">
            <SectionTitle heading={heading} />
          </h2>
          <p>{heading.intro}</p>
        </div>
        <ContactDetails business={business} text={messagesFor(locale).contact} />
      </div>
    </section>
  )
}
