import { useId, useState } from 'react'
import { ATTACHMENT_TYPES } from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'

type AttachmentFieldProps = { text: Messages['quote']; error: string | null }

export function AttachmentField({ text, error }: AttachmentFieldProps) {
  const id = useId()
  const [names, setNames] = useState<string[]>([])
  return (
    <>
      <label className="drop" htmlFor={id}>
        <Icon name="upload" />
        <span>
          <b>{text.attach}</b> — {names.length > 0 ? names.join(', ') : text.attachHint}
        </span>
        <input
          className="visually-hidden"
          id={id}
          name="attachments"
          type="file"
          multiple
          accept={ATTACHMENT_TYPES.join(',')}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => setNames(Array.from(event.target.files ?? [], ({ name }) => name))}
        />
      </label>
      {error && (
        <p className="field__error field--full" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </>
  )
}
