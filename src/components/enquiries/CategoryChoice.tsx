import { useId } from 'react'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import type { QuoteOption } from './useQuoteSelection'

type CategoryChoiceProps = {
  text: Messages['quote']
  categories: QuoteOption[]
  category: QuoteOption | undefined
  image: QuoteOption['presentations'][number] | undefined
  onChoose: (value: string) => void
}

export function CategoryChoice({
  text,
  categories,
  category,
  image,
  onChoose,
}: CategoryChoiceProps) {
  const id = useId()
  return (
    <div className="field field--full">
      <label htmlFor={id}>{text.product}</label>
      <select
        id={id}
        name="category"
        value={category?.id ?? ''}
        onChange={(event) => onChoose(event.target.value)}
      >
        <option value="">{text.noProduct}</option>
        {categories.map((option) => (
          <option key={option.id} value={option.id}>
            {option.title}
          </option>
        ))}
      </select>
      <input type="hidden" name="image" value={image?.id ?? ''} />
      {image && <p className="form__picked">{fill(text.picked, { label: image.label })}</p>}
    </div>
  )
}
