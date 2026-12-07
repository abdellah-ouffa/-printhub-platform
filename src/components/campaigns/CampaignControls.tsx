import type { CampaignSlide } from '@/domains/campaigns/queries'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'

type CampaignControlsProps = {
  stageId: string
  slides: CampaignSlide[]
  index: number
  isPlaying: boolean
  text: Messages['campaigns']
  onToggle: () => void
  onNavigate: (target: number, step: 1 | -1) => void
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

export function CampaignControls({
  stageId,
  slides,
  index,
  isPlaying,
  text,
  onToggle,
  onNavigate,
}: CampaignControlsProps) {
  return (
    <>
      <button
        className={`campaigns__play${isPlaying ? '' : ' is-paused'}`}
        type="button"
        aria-controls={stageId}
        aria-label={isPlaying ? text.stop : text.start}
        onClick={onToggle}
      >
        <Icon name="pause" className="icon-pause" />
        <Icon name="play" className="icon-play" />
      </button>
      <div className="campaigns__pickers" role="group" aria-label={text.choose}>
        {slides.map((slide, position) => (
          <button
            key={slide.id}
            className="picker"
            type="button"
            aria-controls={stageId}
            aria-disabled={position === index ? true : undefined}
            onClick={() => position !== index && onNavigate(position, position > index ? 1 : -1)}
          >
            <span className="picker__num" dir="ltr">
              {twoDigits(position + 1)}
            </span>
            <span className="picker__name">{slide.shortLabel}</span>
            <span className="picker__bar" aria-hidden="true">
              {position === index && <i />}
            </span>
          </button>
        ))}
      </div>
      <p className="campaigns__count" dir="ltr" aria-hidden="true">
        <b>{twoDigits(index + 1)}</b> / {twoDigits(slides.length)}
      </p>
      <div className="campaigns__arrows">
        <button
          className="campaigns__prev"
          type="button"
          aria-controls={stageId}
          aria-label={text.previous}
          onClick={() => onNavigate(index - 1, -1)}
        >
          <Icon name="previous" />
        </button>
        <button
          className="campaigns__next"
          type="button"
          aria-controls={stageId}
          aria-label={text.next}
          onClick={() => onNavigate(index + 1, 1)}
        >
          <Icon name="next" />
        </button>
      </div>
    </>
  )
}
