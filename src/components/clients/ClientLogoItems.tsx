import type { CSSProperties } from 'react'
import type { ClientLogo } from '@/domains/clients/queries'
import { Icon } from '../Icon'

type LogoStyle = CSSProperties & { '--lw': string; '--lh': string }
type ClientLogoItemsProps = { logos: ClientLogo[]; websiteLabel: string; isClone?: boolean }

export function ClientLogoItems({ logos, websiteLabel, isClone = false }: ClientLogoItemsProps) {
  return logos.map(({ id, label, website, src, width, height }) => {
    const style: LogoStyle = { '--lw': `${width}px`, '--lh': `${height}px` }
    const alt = website ? `${label} — ${websiteLabel}` : label
    const logo = (
      <img
        src={src}
        width={width}
        height={height}
        alt={isClone ? '' : alt}
        draggable={false}
        decoding="async"
      />
    )
    return (
      <li key={id} className="clients__item">
        {website ? (
          <a
            className="client client--link"
            href={website}
            rel="noopener"
            style={style}
            draggable={false}
            tabIndex={isClone ? -1 : undefined}
          >
            {logo}
            <Icon name="external" className="client__out" />
          </a>
        ) : (
          <span className="client" style={style}>
            {logo}
          </span>
        )}
      </li>
    )
  })
}
