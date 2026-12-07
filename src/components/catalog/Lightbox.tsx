'use client'

import { useEffect, useRef } from 'react'
import type { GalleryItem } from '@/domains/catalog/queries'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { useSwipe } from '../hooks/useSwipe'
import { Icon } from '../Icon'
import { arrowStep } from './useGallery'

type LightboxProps = {
  title: string
  items: GalleryItem[]
  index: number
  isOpen: boolean
  text: Messages['gallery']
  closeLabel: string
  onSelect: (index: number) => void
  onClose: () => void
}

export function Lightbox({
  title,
  items,
  index,
  isOpen,
  text,
  closeLabel,
  onSelect,
  onClose,
}: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const item = items[index]
  const hasSeveral = items.length > 1
  const move = (step: number) => hasSeveral && onSelect(index + step)
  const swipe = useSwipe({ onSwipe: move })

  useEffect(() => {
    if (isOpen) dialog.current?.showModal()
  }, [isOpen])

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={fill(text.viewer, { title })}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      onKeyDown={(event) => {
        const step = arrowStep(event)
        if (!step) return
        event.preventDefault()
        move(step)
      }}
    >
      {isOpen && item && (
        <>
          <div className="lightbox__bar">
            {hasSeveral && (
              <span className="lightbox__count" dir="ltr" aria-live="polite">
                {index + 1} / {items.length}
              </span>
            )}
            <button
              className="lightbox__close"
              type="button"
              aria-label={closeLabel}
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          <figure className="lightbox__figure" {...swipe}>
            <img
              key={item.id}
              className="lightbox__img"
              src={item.image.full}
              width={item.image.width}
              height={item.image.height}
              alt={item.image.alt}
              style={{ backgroundImage: `url("${encodeURI(item.image.src)}")` }}
            />
            <figcaption className="lightbox__caption">
              {item.image.caption || item.image.alt}
            </figcaption>
          </figure>
          {hasSeveral && (
            <>
              <button
                className="lightbox__nav lightbox__prev"
                type="button"
                aria-label={text.previous}
                onClick={() => move(-1)}
              >
                <Icon name="previous" />
              </button>
              <button
                className="lightbox__nav lightbox__next"
                type="button"
                aria-label={text.next}
                onClick={() => move(1)}
              >
                <Icon name="next" />
              </button>
            </>
          )}
        </>
      )}
    </dialog>
  )
}
