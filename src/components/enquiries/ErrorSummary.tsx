import { useId, type MouseEvent, type Ref } from 'react'
import type { QuoteError, QuoteField } from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'

export type SummaryEntry = { field: QuoteField; message: string; anchor: string | null }

const QUOTE_ORDER: QuoteField[] = [
  'form',
  'category',
  'quantity',
  'preferredDate',
  'message',
  'name',
  'contact',
  'attachments',
]
const CONTACT_ORDER: QuoteField[] = ['form', 'name', 'contact', 'message', 'attachments']

export function anchorOf(formId: string, field: QuoteField): string | null {
  return field === 'form' ? null : `${formId}-${field}`
}

export function summaryEntries(
  errors: QuoteError[],
  messages: Messages['quote']['errors'],
  formId: string,
  isMessage: boolean,
): SummaryEntry[] {
  return (isMessage ? CONTACT_ORDER : QUOTE_ORDER).flatMap((field) => {
    const error = errors.find((entry) => entry.field === field)
    return error ? [{ field, message: messages[error.code], anchor: anchorOf(formId, field) }] : []
  })
}

type ErrorSummaryProps = {
  ref: Ref<HTMLDivElement>
  title: string
  entries: SummaryEntry[]
  onSelect: (field: QuoteField) => void
}

export function ErrorSummary({ ref, title, entries, onSelect }: ErrorSummaryProps) {
  const id = useId()
  const select = (event: MouseEvent<HTMLAnchorElement>, field: QuoteField) => {
    event.preventDefault()
    onSelect(field)
  }
  return (
    <div
      ref={ref}
      className="errors field--full"
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-list`}
    >
      <p className="errors__title" id={`${id}-title`}>
        {title}
      </p>
      <ul className="errors__list" id={`${id}-list`}>
        {entries.map(({ field, message, anchor }) => (
          <li key={field}>
            {anchor ? (
              <a href={`#${anchor}`} onClick={(event) => select(event, field)}>
                {message}
              </a>
            ) : (
              message
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
