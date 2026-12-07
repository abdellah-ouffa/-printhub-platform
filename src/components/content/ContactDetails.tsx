import type { BusinessView } from '@/domains/content/settingsQuery'
import type { Messages } from '@/messages'
import { telephoneLink } from '../enquiries/telephoneLink'
import { Icon } from '../Icon'
import { Picture } from '../Picture'

type ContactDetailsProps = { business: BusinessView; text: Messages['contact'] }

export function ContactDetails({ business, text }: ContactDetailsProps) {
  const { coordinates, directionsUrl, placeUrl, map } = business
  return (
    <>
      <dl className="reach">
        <div>
          <dt>{text.workshop}</dt>
          <dd className="multiline">{business.address}</dd>
          {coordinates && (
            <dd className="reach__note">
              {text.coordinates}{' '}
              <span dir="ltr">
                {coordinates.latitude}, {coordinates.longitude}
              </span>
            </dd>
          )}
          {(directionsUrl || placeUrl) && (
            <dd className="reach__links">
              {directionsUrl && (
                <a className="textlink" href={directionsUrl} rel="noopener">
                  {text.directions} <Icon name="arrow" />
                </a>
              )}
              {placeUrl && (
                <a className="textlink" href={placeUrl} rel="noopener">
                  {text.map}
                </a>
              )}
            </dd>
          )}
        </div>
        {business.openingHours && (
          <div>
            <dt>{text.hours}</dt>
            <dd className="multiline">{business.openingHours}</dd>
          </div>
        )}
        <div>
          <dt>{text.phone}</dt>
          {business.phones.map(({ label, number }) => (
            <dd key={number} className="reach__phone">
              <a href={telephoneLink(number)}>
                <span dir="ltr">{number}</span>
                {label && <small>{label}</small>}
              </a>
            </dd>
          ))}
        </div>
        <div>
          <dt>{text.email}</dt>
          <dd>
            <a href={`mailto:${business.email}`} dir="ltr">
              {business.email}
            </a>
          </dd>
        </div>
      </dl>
      {map && (
        <figure className="reach__map">
          <Picture image={map} sizes="(max-width: 1400px) 100vw, 1216px" />
          {map.caption && <figcaption>{map.caption}</figcaption>}
        </figure>
      )}
    </>
  )
}
