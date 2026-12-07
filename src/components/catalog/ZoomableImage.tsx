'use client'

import { useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { ImageView } from '@/domains/media/imageView'
import { Picture } from '../Picture'

const ZOOM_FACTOR = 2.4

type ZoomableImageProps = {
  image: ImageView
  label: string
  onOpen: (trigger: HTMLElement) => void
}

function zoomStyle(event: PointerEvent<HTMLElement>, image: ImageView): CSSProperties | null {
  const box = event.currentTarget.getBoundingClientRect()
  const ratio = image.width / image.height
  const width = Math.min(box.width, box.height * ratio)
  const height = width / ratio
  const x = event.clientX - box.left
  const y = event.clientY - box.top
  const horizontal = (x - (box.width - width) / 2) / width
  const vertical = (y - (box.height - height) / 2) / height
  const isOutside = [horizontal, vertical].some((ratioInside) => ratioInside < 0 || ratioInside > 1)
  if (isOutside) return null
  const zoomedWidth = width * ZOOM_FACTOR
  const zoomedHeight = height * ZOOM_FACTOR
  const left = Math.min(0, Math.max(box.width - zoomedWidth, x - horizontal * zoomedWidth))
  const top = Math.min(0, Math.max(box.height - zoomedHeight, y - vertical * zoomedHeight))
  return {
    backgroundImage: `url("${encodeURI(image.full)}")`,
    backgroundSize: `${zoomedWidth}px ${zoomedHeight}px`,
    backgroundPosition: `${left}px ${top}px`,
  }
}

export function ZoomableImage({ image, label, onOpen }: ZoomableImageProps) {
  const [zoom, setZoom] = useState<CSSProperties | null>(null)
  return (
    <button
      className="gallery__main"
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      onPointerMove={(event) => event.pointerType === 'mouse' && setZoom(zoomStyle(event, image))}
      onPointerLeave={() => setZoom(null)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        setZoom(null)
        onOpen(event.currentTarget)
      }}
    >
      <Picture
        className="gallery__img"
        image={image}
        sizes="(max-width: 760px) calc(100vw - 40px), 52vw"
        priority
      />
      <span
        className={`gallery__zoom${zoom ? ' is-active' : ''}`}
        style={zoom ?? undefined}
        aria-hidden="true"
      />
    </button>
  )
}
