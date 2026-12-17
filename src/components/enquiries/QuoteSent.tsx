import { useEffect, useRef } from 'react'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'

type QuoteSentProps = {
  text: Messages['quote']
  reference: string
  onAnother: () => void
}

export function QuoteSent({ text, reference, onAnother }: QuoteSentProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])
  return (
    <div className="form form--sent">
      <h3 ref={heading} tabIndex={-1}>
        {text.sentTitle}
      </h3>
      <p>{fill(text.sentText, { reference })}</p>
      <p className="form__next">{text.sentNext}</p>
      <button className="btn btn--line" type="button" onClick={onAnother}>
        {text.another}
      </button>
    </div>
  )
}
