'use client'

import Link from 'next/link'
import { useCallback, useState, type CSSProperties, type Ref } from 'react'
import type { CampaignSlide } from '@/domains/campaigns/queries'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'

type CampaignSlidePanelProps = {
  slide: CampaignSlide
  isActive: boolean
  isMoving: boolean
  shouldLoad: boolean
  text: Messages['campaigns']
  panelRef: Ref<HTMLDivElement>
}

type FocalStyle = CSSProperties & { '--fx': string; '--fy': string }
type ImageState = 'loading' | 'loaded' | 'missing'

function panelClasses(isActive: boolean, isMoving: boolean): string {
  return ['campaign', isActive && 'is-active', isMoving && 'is-moving'].filter(Boolean).join(' ')
}

export function CampaignSlidePanel({
  slide,
  isActive,
  isMoving,
  shouldLoad,
  text,
  panelRef,
}: CampaignSlidePanelProps) {
  const [imageState, setImageState] = useState<ImageState>('loading')
  const titleId = `campaign-title-${slide.id}`
  const { image, mobileImage } = slide
  const focalStyle: FocalStyle = { '--fx': `${image.focalX}%`, '--fy': `${image.focalY}%` }

  const detectSettledImage = useCallback((element: HTMLImageElement | null) => {
    if (element?.complete) setImageState(element.naturalWidth > 0 ? 'loaded' : 'missing')
  }, [])

  return (
    <div
      ref={panelRef}
      className={panelClasses(isActive, isMoving)}
      role="group"
      aria-roledescription={text.slideRole}
      aria-labelledby={titleId}
      aria-hidden={isActive ? undefined : true}
      inert={!isActive}
    >
      <div className={`campaign__media is-${imageState}`}>
        {shouldLoad && (
          <picture>
            <source
              media="(max-width: 760px)"
              srcSet={mobileImage.srcSet}
              sizes="130vw"
              width={mobileImage.width}
              height={mobileImage.height}
            />
            <img
              ref={detectSettledImage}
              src={image.src}
              srcSet={image.srcSet}
              sizes="100vw"
              width={image.width}
              height={image.height}
              alt={image.alt}
              decoding="async"
              loading="lazy"
              onLoad={() => setImageState('loaded')}
              onError={() => setImageState('missing')}
              style={focalStyle}
            />
          </picture>
        )}
      </div>
      <div className="campaign__body">
        <div className="wrap">
          <div className="campaign__copy">
            {slide.kicker && <p className="campaign__kicker caps">{slide.kicker}</p>}
            <h3 className="campaign__title" id={titleId}>
              {slide.title}
            </h3>
            <p className="campaign__text">{slide.description}</p>
            {slide.offerConditions && (
              <p className="campaign__conditions">
                <strong>{text.conditions}</strong> {slide.offerConditions}
              </p>
            )}
            <Link className="btn btn--ink campaign__cta" href={slide.href}>
              {slide.ctaLabel} <Icon name="arrow" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
