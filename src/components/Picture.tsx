import type { CSSProperties } from 'react'
import type { ImageView } from '@/domains/media/imageView'

type PictureProps = {
  image: ImageView
  sizes: string
  priority?: boolean
  decorative?: boolean
  className?: string
  style?: CSSProperties
}

export function Picture({
  image,
  sizes,
  priority = false,
  decorative = false,
  className,
  style,
}: PictureProps) {
  return (
    <img
      className={className}
      src={image.src}
      srcSet={image.srcSet || undefined}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={decorative ? '' : image.alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      style={style}
    />
  )
}
