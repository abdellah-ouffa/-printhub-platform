'use client'

import {
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import type { MenuFamily } from '@/domains/navigation/productMenuQuery'
import { findNextFocus } from './menuFocus'
import { MenuIcon } from './MenuIcon'
import type { ProductMenuText } from './ProductPane'
import { ProductPanel } from './ProductPanel'
import { loadMenuImage } from './ProductPreview'
import { useHoverMenu } from './useHoverMenu'
import { useWrappedRows } from './useWrappedRows'

type ProductMenuProps = { families: MenuFamily[]; text: ProductMenuText }

const isMouse = (event: PointerEvent) => event.pointerType === 'mouse'
const isMouseClick = ({ nativeEvent }: MouseEvent) =>
  nativeEvent instanceof window.PointerEvent && nativeEvent.pointerType === 'mouse'

function splitTitle(title: string): [string, string] {
  const [, first = title, second = ''] = /^(\S+(?: &)?) (.+)$/.exec(title) ?? []
  return [first, second]
}

export function ProductMenu({ families, text }: ProductMenuProps) {
  const container = useRef<HTMLElement>(null)
  const bar = useRef<HTMLUListElement>(null)
  const hasLoadedCovers = useRef(false)
  const { openId, show, hoverTab, steer, keepOpen, leave } = useHoverMenu(container)
  useWrappedRows(bar)
  const [shownId, setShownId] = useState<number | null>(null)
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')
  const indexOf = (id: number | null) => families.findIndex((family) => family.id === id)

  if (openId !== null && openId !== shownId) {
    setDirection(indexOf(openId) >= indexOf(shownId) ? 'forward' : 'backward')
    setShownId(openId)
  }
  const shown = families[indexOf(shownId)]

  const loadCovers = () => {
    if (hasLoadedCovers.current) return
    hasLoadedCovers.current = true
    for (const { image } of families) if (image) void loadMenuImage(image)
  }
  const closeWhenFocusLeaves = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget
    if (next && !event.currentTarget.contains(next)) show(null)
  }
  const moveFocus = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return
    const target = findNextFocus(event.currentTarget, event.shiftKey)
    if (!target) return
    event.preventDefault()
    target.focus()
  }

  return (
    <nav
      ref={container}
      className="products"
      aria-label={text.label}
      onPointerEnter={loadCovers}
      onPointerLeave={(event) => isMouse(event) && leave()}
      onFocus={loadCovers}
      onBlur={closeWhenFocusLeaves}
      onKeyDown={moveFocus}
    >
      <ul ref={bar} className="wrap products__bar" role="list">
        {families.map((family) => {
          const isOpen = family.id === openId
          const [first, second] = splitTitle(family.title)
          return (
            <li key={family.id}>
              <button
                className="products__tab"
                type="button"
                aria-expanded={isOpen}
                aria-controls={isOpen ? 'products-panel' : undefined}
                onPointerEnter={(event) => isMouse(event) && hoverTab(family.id)}
                onPointerMove={(event) => isMouse(event) && steer(family.id, event)}
                onClick={(event) => show(isOpen && !isMouseClick(event) ? null : family.id)}
              >
                <MenuIcon name={family.icon} />
                <span>{first}</span> <span>{second}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {shown && (
        <div
          id="products-panel"
          className="products__panel"
          data-open={openId !== null || undefined}
          onPointerEnter={keepOpen}
          onTransitionEnd={({ target, currentTarget }) => {
            if (openId === null && target === currentTarget) setShownId(null)
          }}
        >
          <ProductPanel
            family={shown}
            direction={direction}
            text={text}
            onNavigate={() => show(null)}
          />
        </div>
      )}
    </nav>
  )
}
