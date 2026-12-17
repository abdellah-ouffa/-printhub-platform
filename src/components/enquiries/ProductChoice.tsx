import { useId, useRef } from 'react'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import type { QuoteOption, QuotePresentation } from './useQuoteSelection'

type ProductChoiceProps = {
  text: Messages['quote']
  products: QuoteOption[]
  hasCatalogue: boolean
  category: QuoteOption | undefined
  image: QuotePresentation | undefined
  onChoose: (id: number | null) => void
  onRemoveImage: () => void
  error: string | null
  anchor?: string
}

function ProductCard({
  value,
  title,
  thumbnail,
  checked,
  describedBy,
  onChange,
  plain = false,
}: {
  value: string
  title: string
  thumbnail: string | null
  checked: boolean
  describedBy: string | undefined
  onChange: () => void
  plain?: boolean
}) {
  const id = useId()
  return (
    <label className={plain ? 'pick pick--product pick--plain' : 'pick pick--product'}>
      <input
        className="pick__input"
        type="radio"
        name="category"
        value={value}
        checked={checked}
        onChange={onChange}
        aria-labelledby={id}
        aria-describedby={describedBy}
      />
      {!plain && (
        <span className="pick__media" aria-hidden="true">
          {thumbnail && <img src={thumbnail} alt="" loading="lazy" />}
        </span>
      )}
      <span className="pick__text">
        <span className="pick__title" id={id}>
          {title}
        </span>
      </span>
      <span className="pick__mark" aria-hidden="true">
        <Icon name="check" />
      </span>
    </label>
  )
}

export function ProductChoice({
  text,
  products,
  hasCatalogue,
  category,
  image,
  onChoose,
  onRemoveImage,
  error,
  anchor,
}: ProductChoiceProps) {
  const id = useId()
  const group = useRef<HTMLFieldSetElement>(null)
  const imageInput = <input type="hidden" name="image" value={image?.id ?? ''} />
  if (!hasCatalogue) return imageInput
  const errorId = error ? `${id}-error` : undefined
  const removeImage = () => {
    group.current?.querySelector<HTMLInputElement>('input[name="category"]:checked')?.focus()
    onRemoveImage()
  }
  return (
    <fieldset
      ref={group}
      id={anchor}
      className="field field--full picker picker--product"
      data-invalid={error ? '' : undefined}
    >
      <legend>{text.product}</legend>
      {products.length === 0 ? (
        <>
          <p className="picker__empty">{text.noProductForService}</p>
          <input type="hidden" name="category" value="" />
        </>
      ) : (
        <div className="picker__grid">
          <ProductCard
            value=""
            title={text.noProduct}
            thumbnail={null}
            plain
            checked={!category}
            describedBy={errorId}
            onChange={() => onChoose(null)}
          />
          {products.map((option) => (
            <ProductCard
              key={option.id}
              value={String(option.id)}
              title={option.title}
              thumbnail={option.thumbnail}
              checked={category?.id === option.id}
              describedBy={errorId}
              onChange={() => onChoose(option.id)}
            />
          ))}
        </div>
      )}
      {error && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
      {imageInput}
      {image && (
        <div className="picked">
          <img className="picked__thumb" src={image.thumbnail} alt="" loading="lazy" />
          <p className="picked__label">{fill(text.picked, { label: image.label })}</p>
          <button className="picked__remove" type="button" onClick={removeImage}>
            {text.removeImage}
          </button>
        </div>
      )}
    </fieldset>
  )
}
