import Link from 'next/link'
import type { MenuFamily } from '@/domains/navigation/productMenuQuery'
import { Icon } from '../Icon'
import { MenuIcon } from './MenuIcon'

type MobileProductsProps = { families: MenuFamily[]; label: string; onNavigate: () => void }

export function MobileProducts({ families, label, onNavigate }: MobileProductsProps) {
  if (families.length === 0) return null
  return (
    <nav className="menu__group" aria-label={label}>
      <p className="menu__heading caps">{label}</p>
      <div className="menu__families">
        {families.map((family) => (
          <details key={family.id} name="menu-families">
            <summary>
              <MenuIcon name={family.icon} />
              <span>{family.title}</span>
              <Icon name="next" />
            </summary>
            {family.groups.map((group) => (
              <div key={group.id}>
                <p className="products__heading">{group.title}</p>
                <ul role="list">
                  {group.items.map((item) => {
                    const image = item.image ?? family.image
                    return (
                      <li key={item.id}>
                        <Link
                          className="menu__product"
                          href={item.href}
                          prefetch={false}
                          onClick={onNavigate}
                        >
                          {image && (
                            <img
                              src={image.thumbnail}
                              width={64}
                              height={48}
                              alt=""
                              loading="lazy"
                            />
                          )}
                          <span>
                            {item.label}
                            {item.description && <small>{item.description}</small>}
                          </span>
                          {item.badge && <b>{item.badge}</b>}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </details>
        ))}
      </div>
    </nav>
  )
}
