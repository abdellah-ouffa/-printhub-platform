import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import type { QuoteError, QuoteErrorCode, QuoteField } from '@/domains/enquiries/quoteSchema'
import { sendQuote } from './sendQuote'
import { submissionContent } from './submissionContent'

export type Submission =
  | { state: 'editing'; errors: QuoteError[] }
  | { state: 'sending'; errors: QuoteError[] }
  | { state: 'sent'; reference: string }

type Attempt = { key: string; content: string }

const NOT_SUBMITTED: Submission = { state: 'editing', errors: [] }

export function withAttachments(data: FormData, files: File[]): FormData {
  data.delete('attachments')
  for (const file of files) data.append('attachments', file)
  return data
}

export function useQuoteSubmission(files: File[]) {
  const inFlight = useRef(false)
  const attempt = useRef<Attempt | null>(null)
  const summary = useRef<HTMLDivElement>(null)
  const [submission, setSubmission] = useState<Submission>(NOT_SUBMITTED)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    const form = event.currentTarget
    const data = withAttachments(new FormData(form), files)
    const content = submissionContent(data)
    if (attempt.current?.content !== content) {
      attempt.current = { key: crypto.randomUUID(), content }
    }
    data.set('submissionKey', attempt.current.key)
    setSubmission({ state: 'sending', errors: [] })
    const response = await sendQuote(data)
    inFlight.current = false
    if ('reference' in response) {
      attempt.current = null
      setSubmission({ state: 'sent', reference: response.reference })
      return
    }
    flushSync(() => setSubmission({ state: 'editing', errors: response.errors }))
    const target = summary.current ?? form.querySelector('button[type="submit"]')
    if (target instanceof HTMLElement) target.focus()
  }

  const replaceError = (field: QuoteField, code: QuoteErrorCode | null) =>
    setSubmission((current) => {
      if (current.state === 'sent') return current
      const kept = current.errors.filter((entry) => entry.field !== field)
      if (!code && kept.length === current.errors.length) return current
      return { ...current, errors: code ? [...kept, { field, code }] : kept }
    })

  const reset = () => setSubmission(NOT_SUBMITTED)

  return { submission, summary, submit, replaceError, reset }
}
