import type { KeyboardEvent } from 'react'
import type { GalleryItem } from '@/domains/catalog/queries'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'

type GalleryThumbnailsProps = {
  items: GalleryItem[]
  selected: number
  text: Messages['gallery']
  onSelect: (index: number) => void
  onPreview: (index: number | null) => void
  findTarget: (event: KeyboardEvent<HTMLElement>, index: number) => number | null
}

export function GalleryThumbnails({
  items,
  selected,
  text,
  onSelect,
  onPreview,
  findTarget,
}: GalleryThumbnailsProps) {
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const target = findTarget(event, index)
    if (target === null) return
    event.preventDefault()
    const sibling = event.currentTarget.parentElement?.children[target]
    if (sibling instanceof HTMLElement) sibling.focus()
  }

  return (
    <div className="gallery__thumbs" role="group" aria-label={text.thumbnails}>
      {items.map(({ id, image }, index) => (
        <button
          key={id}
          className="thumb"
          type="button"
          aria-pressed={index === selected}
          aria-label={fill(text.thumbnail, { number: index + 1, alt: image.alt })}
          onClick={() => onSelect(index)}
          onFocus={() => onPreview(index)}
          onBlur={() => onPreview(null)}
          onPointerEnter={(event) => event.pointerType === 'mouse' && onPreview(index)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && onPreview(null)}
          onKeyDown={(event) => moveFocus(event, index)}
        >
          <img
            src={image.thumbnail}
            width={image.width}
            height={image.height}
            alt=""
            decoding="async"
          />
        </button>
      ))}
    </div>
  )
}
