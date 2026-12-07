'use client'

import Link from 'next/link'
import { useRef, useState, type ReactNode } from 'react'
import type { GalleryItem } from '@/domains/catalog/queries'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { useSwipe } from '../hooks/useSwipe'
import { Icon } from '../Icon'
import { GalleryThumbnails } from './GalleryThumbnails'
import { Lightbox } from './Lightbox'
import { useGallery } from './useGallery'
import { ZoomableImage } from './ZoomableImage'

type CategoryExplorerProps = {
  title: string
  items: GalleryItem[]
  quotePath: string
  categoryId: number
  text: Pick<Messages, 'gallery' | 'catalogue' | 'common'>
  heading: ReactNode
  footnote: ReactNode
}

export function CategoryExplorer({
  title,
  items,
  quotePath,
  categoryId,
  text,
  heading,
  footnote,
}: CategoryExplorerProps) {
  const gallery = useGallery(items.length)
  const [isOpen, setIsOpen] = useState(false)
  const opener = useRef<HTMLElement | null>(null)
  const hasSwiped = useRef(false)
  const shown = items[gallery.shown]
  const chosen = items[gallery.selected]
  const hasSeveral = items.length > 1

  const swipe = useSwipe({
    onSwipe: (step) => {
      if (!hasSeveral) return
      hasSwiped.current = true
      gallery.select(gallery.selected + step)
    },
  })

  const open = (trigger: HTMLElement) => {
    if (hasSwiped.current) {
      hasSwiped.current = false
      return
    }
    opener.current = trigger
    setIsOpen(true)
  }

  const close = () => {
    setIsOpen(false)
    opener.current?.focus()
  }

  const quoteQuery = new URLSearchParams({ category: String(categoryId) })
  if (chosen) quoteQuery.set('image', String(chosen.id))

  return (
    <div className="collection__grid">
      <section className="gallery" aria-label={fill(text.gallery.label, { title })}>
        {shown && chosen ? (
          <>
            {hasSeveral && (
              <GalleryThumbnails
                items={items}
                selected={gallery.selected}
                text={text.gallery}
                onSelect={gallery.select}
                onPreview={gallery.setPreviewed}
                findTarget={gallery.keyboardTarget}
              />
            )}
            <div className="gallery__stage" {...swipe}>
              <ZoomableImage
                image={shown.image}
                label={fill(text.gallery.enlargeImage, { alt: shown.image.alt })}
                onOpen={open}
              />
              {hasSeveral && (
                <span className="gallery__count" dir="ltr" aria-hidden="true">
                  {gallery.selected + 1} / {items.length}
                </span>
              )}
              <button
                className="gallery__enlarge"
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => open(event.currentTarget)}
              >
                <Icon name="expand" />
                {text.gallery.enlarge}
              </button>
            </div>
            <p className="gallery__caption" aria-live="polite">
              {chosen.image.caption || chosen.image.alt}
            </p>
            <p className="gallery__hint">
              <span className="hint-fine">{text.gallery.hintPointer}</span>
              {hasSeveral && <span className="hint-touch">{text.gallery.hintTouch}</span>}
            </p>
            <Lightbox
              title={title}
              items={items}
              index={gallery.selected}
              isOpen={isOpen}
              text={text.gallery}
              closeLabel={text.common.close}
              onSelect={gallery.select}
              onClose={close}
            />
          </>
        ) : (
          <p className="empty-state">{text.gallery.empty}</p>
        )}
      </section>
      <div className="collection__info">
        {heading}
        <div className="collection__actions">
          <Link className="btn btn--ink btn--lg" href={`${quotePath}?${quoteQuery}`}>
            {text.catalogue.quoteProduct} <Icon name="arrow" />
          </Link>
        </div>
        {footnote}
      </div>
    </div>
  )
}
