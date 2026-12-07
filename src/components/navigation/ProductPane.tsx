import Link from 'next/link'
import { useState } from 'react'
import type { MenuFamily, MenuItem } from '@/domains/navigation/productMenuQuery'
import { Icon } from '../Icon'
import { toMenuPages } from './menuPages'

export type ProductMenuText = { label: string; previous: string; next: string }

type ProductPaneProps = {
  family: MenuFamily
  text: ProductMenuText
  activeId: string | null
  isLeaving: boolean
  onActivate: (item: MenuItem) => void
  onNavigate: () => void
  onLeft: () => void
}

type PagerProps = {
  text: ProductMenuText
  page: number
  total: number
  onChange: (page: number) => void
}

function Pager({ text, page, total, onChange }: PagerProps) {
  return (
    <div className="products__pager">
      <button
        type="button"
        aria-label={text.previous}
        aria-disabled={page === 0}
        onClick={() => onChange(Math.max(page - 1, 0))}
      >
        <Icon name="previous" />
      </button>
      <span aria-live="polite">
        {page + 1} / {total}
      </span>
      <button
        type="button"
        aria-label={text.next}
        aria-disabled={page === total - 1}
        onClick={() => onChange(Math.min(page + 1, total - 1))}
      >
        <Icon name="next" />
      </button>
    </div>
  )
}

export function ProductPane(props: ProductPaneProps) {
  const { family, text, activeId, isLeaving, onActivate, onNavigate, onLeft } = props
  const [page, setPage] = useState(0)
  const pages = toMenuPages(family.groups)
  const shown = Math.min(page, pages.length - 1)

  return (
    <div
      className={isLeaving ? 'products__pane is-leaving' : 'products__pane'}
      inert={isLeaving}
      onAnimationEnd={({ target, currentTarget }) => {
        if (isLeaving && target === currentTarget) onLeft()
      }}
    >
      <div className="products__columns" key={shown}>
        {pages[shown]?.map((column, index) => (
          <div key={index}>
            {column.map((group) => (
              <div className="products__group" key={group.id}>
                <p className="products__heading">{group.title}</p>
                <ul role="list">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <Link
                        className="products__link"
                        href={item.href}
                        data-active={item.id === activeId || undefined}
                        prefetch={false}
                        onPointerEnter={() => onActivate(item)}
                        onFocus={() => onActivate(item)}
                        onClick={onNavigate}
                      >
                        <span>{item.label}</span>
                        {item.badge && <b>{item.badge}</b>}
                        <Icon name="arrow" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
      {pages.length > 1 && (
        <Pager text={text} page={shown} total={pages.length} onChange={setPage} />
      )}
    </div>
  )
}
