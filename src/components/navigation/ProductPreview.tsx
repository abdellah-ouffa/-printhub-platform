import { useEffect, useState } from 'react'
import type { MenuImage } from '@/domains/navigation/productMenuQuery'

type Layer = { id: number; image: MenuImage }
const PREVIEW_SIZES = '420px'

export async function loadMenuImage(
  { src, srcSet }: MenuImage,
  priority: 'high' | 'low' = 'low',
): Promise<void> {
  const loader = new Image()
  loader.fetchPriority = priority
  loader.sizes = PREVIEW_SIZES
  if (srcSet) loader.srcset = srcSet
  loader.src = src
  await loader.decode().catch(() => undefined)
}

function addLayer(layers: Layer[], image: MenuImage): Layer[] {
  const top = layers[layers.length - 1]
  if (top?.image.src === image.src) return layers
  return [...layers.slice(-1), { id: (top?.id ?? 0) + 1, image }]
}

export function ProductPreview({ image }: { image: MenuImage | null }) {
  const [layers, setLayers] = useState<Layer[]>(() => (image ? [{ id: 0, image }] : []))

  useEffect(() => {
    if (!image) return
    let isCurrent = true
    void loadMenuImage(image, 'high').then(() => {
      if (isCurrent) setLayers((previous) => addLayer(previous, image))
    })
    return () => {
      isCurrent = false
    }
  }, [image])

  return (
    <div className="products__frame">
      {layers.map(({ id, image: { src, srcSet } }) => (
        <div className="products__slide" key={id}>
          {['products__backdrop', 'products__photo'].map((className) => (
            <img
              key={className}
              className={className}
              sizes={PREVIEW_SIZES}
              srcSet={srcSet || undefined}
              src={src}
              alt=""
            />
          ))}
        </div>
      ))}
    </div>
  )
}
