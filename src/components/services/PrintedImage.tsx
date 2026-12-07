'use client'

import { useState } from 'react'
import type { ImageView } from '@/domains/media/imageView'
import { Picture } from '../Picture'

type PrintedImageProps = {
  image: ImageView
  sizes: string
  printFirst?: boolean
  priority?: boolean
}

export function PrintedImage({
  image,
  sizes,
  printFirst = false,
  priority = false,
}: PrintedImageProps) {
  const [target, setTarget] = useState(image)
  const [base, setBase] = useState<ImageView | null>(printFirst ? null : image)
  const [readySrc, setReadySrc] = useState<string | null>(null)
  if (image.src !== target.src) setTarget(image)
  const isPrinting = base?.src !== target.src

  return (
    <div className="print">
      {base && (
        <Picture
          className="print__base"
          image={base}
          sizes={sizes}
          priority={priority}
          decorative
        />
      )}
      {isPrinting && (
        <div
          key={target.src}
          className="print__layer"
          data-ready={readySrc === target.src || undefined}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setBase(target)
          }}
        >
          <img
            src={target.src}
            srcSet={target.srcSet || undefined}
            sizes={sizes}
            width={target.width}
            height={target.height}
            alt=""
            decoding="async"
            onLoad={() => setReadySrc(target.src)}
            ref={(node) => {
              if (node?.complete && node.naturalWidth > 0) setReadySrc(target.src)
            }}
          />
          <span className="print__head" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      )}
    </div>
  )
}
