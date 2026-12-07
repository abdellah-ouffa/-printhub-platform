import { env } from '@/config/env'
import type { Media } from '@/payload-types'

export type ImageView = {
  src: string
  srcSet: string
  thumbnail: string
  full: string
  width: number
  height: number
  alt: string
  caption: string | null
  focalX: number
  focalY: number
}

type MediaReference = number | Media | null | undefined
type Source = { url: string; width: number }
type Rendition = { url?: string | null; width?: number | null }

const CENTER = 50

function toSource(rendition: Rendition | undefined): Source | null {
  return rendition?.url && rendition.width ? { url: rendition.url, width: rendition.width } : null
}

function canDisplay(media: MediaReference): media is Media {
  if (!media || typeof media === 'number') return false
  return !media.isDemo || env.SHOW_DEMO_CONTENT
}

function responsiveSources({ sizes }: Media, original: Source): Source[] {
  const renditions = [sizes?.small, sizes?.medium, sizes?.large, sizes?.wide]
    .map(toSource)
    .filter((source) => source !== null)
  return renditions.length > 0 ? renditions : [original]
}

export function toImageView(media: MediaReference): ImageView | null {
  if (!canDisplay(media)) return null
  const { url, width, height } = media
  if (!url || !width || !height) return null
  return {
    src: toSource(media.sizes?.medium)?.url ?? url,
    srcSet: responsiveSources(media, { url, width })
      .map((source) => `${source.url} ${source.width}w`)
      .join(', '),
    thumbnail: toSource(media.sizes?.thumb)?.url ?? url,
    full: url,
    width,
    height,
    alt: media.alt ?? '',
    caption: media.caption ?? null,
    focalX: media.focalX ?? CENTER,
    focalY: media.focalY ?? CENTER,
  }
}
