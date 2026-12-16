import { useRef, useState, type ChangeEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Locale } from '@/config/locales'
import { readableSize } from '@/domains/enquiries/fileSize'
import {
  ATTACHMENT_TYPES,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
} from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { addFiles, fileKey, type FileRejection } from './attachmentSelection'

type AttachmentFieldProps = {
  id: string
  locale: Locale
  text: Messages['quote']
  files: File[]
  onChange: (files: File[]) => void
  error: string | null
}

export function AttachmentField({
  id,
  locale,
  text,
  files,
  onChange,
  error,
}: AttachmentFieldProps) {
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [rejected, setRejected] = useState<FileRejection[]>([])
  const [notice, setNotice] = useState('')
  const limit = readableSize(MAX_ATTACHMENT_BYTES, locale)
  const rejection = ({ name, problem }: FileRejection) =>
    fill(text.files.rejected[problem], { name, size: limit, max: MAX_ATTACHMENTS })
  const invalid = rejected.length > 0 || error !== null

  const add = (event: ChangeEvent<HTMLInputElement>) => {
    const selection = addFiles(files, Array.from(event.target.files ?? []))
    event.target.value = ''
    const added =
      selection.added.length > 0 ? fill(text.files.added, { count: selection.added.length }) : ''
    setRejected(selection.rejected)
    setNotice([added, ...selection.rejected.map(rejection)].filter(Boolean).join(' '))
    onChange(selection.files)
  }

  const remove = (index: number) => {
    const removed = files[index]
    const remaining = files.filter((_, position) => position !== index)
    flushSync(() => {
      setRejected([])
      setNotice(removed ? fill(text.files.removed, { name: removed.name }) : '')
      onChange(remaining)
    })
    const buttons = list.current?.querySelectorAll('button') ?? []
    const next = buttons[Math.min(index, buttons.length - 1)] ?? input.current
    next?.focus()
  }

  return (
    <div className="attach field--full">
      <label className="drop" htmlFor={id}>
        <Icon name="upload" />
        <span className="drop__text">
          <b>{text.attach}</b>
          <span id={`${id}-hint`}>
            {fill(text.attachHint, { max: MAX_ATTACHMENTS, size: limit })}
          </span>
        </span>
        <input
          ref={input}
          className="visually-hidden"
          id={id}
          name="attachments"
          type="file"
          multiple
          accept={ATTACHMENT_TYPES.join(',')}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={invalid ? `${id}-hint ${id}-error` : `${id}-hint`}
          onChange={add}
        />
      </label>
      {files.length > 0 && (
        <ul
          className="files"
          ref={list}
          aria-label={fill(text.files.list, { count: files.length, max: MAX_ATTACHMENTS })}
        >
          {files.map((file, index) => (
            <li className="file" key={fileKey(file)}>
              <Icon name="file" />
              <span className="file__name" dir="auto" title={file.name}>
                {file.name}
              </span>
              <span className="file__size">{readableSize(file.size, locale)}</span>
              <button
                className="file__remove"
                type="button"
                aria-label={fill(text.files.removeLabel, { name: file.name })}
                onClick={() => remove(index)}
              >
                {text.files.remove}
              </button>
            </li>
          ))}
        </ul>
      )}
      {invalid && (
        <div className="field__error" id={`${id}-error`}>
          {rejected.map((entry, index) => (
            <p key={`${index}-${entry.name}`}>{rejection(entry)}</p>
          ))}
          {error && <p>{error}</p>}
        </div>
      )}
      <p className="visually-hidden" role="status">
        {notice}
      </p>
    </div>
  )
}
