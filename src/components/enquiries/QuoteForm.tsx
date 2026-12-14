'use client'

import { useId, useRef, useState, type FormEvent } from 'react'
import type { Locale } from '@/config/locales'
import { DEADLINES, type QuoteError, type QuoteField } from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { LoadingDots } from '../LoadingDots'
import { AttachmentField } from './AttachmentField'
import { CategoryChoice } from './CategoryChoice'
import { sendQuote } from './sendQuote'
import { FormTrap } from '../forms/FormTrap'
import { prepareForm } from '../forms/protectedPost'
import { ServiceChoice } from './ServiceChoice'
import { TextField } from './TextField'
import { useCustomerPrefill } from './useCustomerPrefill'
import { useQuoteSelection, type QuoteOption } from './useQuoteSelection'

type QuoteFormProps = {
  locale: Locale
  text: Messages['quote']
  services: { id: number; title: string }[]
  categories?: QuoteOption[]
  initialCategory?: number | null
  initialImage?: number | null
  isMessage?: boolean
}
type Submission =
  | { state: 'editing'; errors: QuoteError[] }
  | { state: 'sending'; errors: QuoteError[] }
  | { state: 'sent'; reference: string }

const NOT_SUBMITTED: Submission = { state: 'editing', errors: [] }

function focusFirstError(form: HTMLFormElement, errors: QuoteError[]): void {
  const field = errors[0] ? form.elements.namedItem(errors[0].field) : null
  if (field instanceof HTMLElement) field.focus()
}

export function QuoteForm({
  locale,
  text,
  services,
  categories = [],
  initialCategory = null,
  initialImage = null,
  isMessage = false,
}: QuoteFormProps) {
  const id = useId()
  const submissionKey = useRef<string | null>(null)
  const formRef = useCustomerPrefill()
  const [submission, setSubmission] = useState<Submission>(NOT_SUBMITTED)
  const selection = useQuoteSelection({
    services,
    categories,
    initialCategory,
    initialImage,
    preselectService: !isMessage,
  })

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submission.state === 'sending') return
    const form = event.currentTarget
    submissionKey.current ??= crypto.randomUUID()
    const data = new FormData(form)
    data.set('submissionKey', submissionKey.current)
    setSubmission({ state: 'sending', errors: [] })
    const response = await sendQuote(data)
    if ('reference' in response) {
      submissionKey.current = null
      setSubmission({ state: 'sent', reference: response.reference })
      return
    }
    setSubmission({ state: 'editing', errors: response.errors })
    focusFirstError(form, response.errors)
  }

  if (submission.state === 'sent') {
    return (
      <div className="form form--sent" role="status">
        <h3>{text.sentTitle}</h3>
        <p>{fill(text.sentText, { reference: submission.reference })}</p>
        <button
          className="btn btn--line"
          type="button"
          onClick={() => setSubmission(NOT_SUBMITTED)}
        >
          {text.another}
        </button>
      </div>
    )
  }

  const errorFor = (field: QuoteField): string | null => {
    const error = submission.errors.find((entry) => entry.field === field)
    return error ? text.errors[error.code] : null
  }
  const formError = errorFor('form')
  const messageError = errorFor('message')
  const isSending = submission.state === 'sending'

  return (
    <form
      ref={formRef}
      className="form"
      onSubmit={submit}
      onFocus={() => prepareForm('quote')}
      noValidate
    >
      <FormTrap />
      <div className="form__head">
        <h3>{text.title}</h3>
        <span>{text.required}</span>
      </div>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="kind" value={isMessage ? 'contact' : 'quote'} />
      <ServiceChoice
        label={text.projectType}
        services={services}
        selected={selection.service}
        onSelect={selection.setService}
      />
      {!isMessage && (
        <>
          <CategoryChoice
            text={text}
            categories={categories}
            category={selection.category}
            image={selection.image}
            onChoose={selection.chooseCategory}
            error={errorFor('category')}
          />
          <TextField
            label={text.dimensions}
            name="dimensions"
            maxLength={200}
            placeholder={text.dimensionsHint}
          />
          <div className="field">
            <label htmlFor={`${id}-deadline`}>{text.deadline}</label>
            <select id={`${id}-deadline`} name="deadline">
              {DEADLINES.map((deadline) => (
                <option key={deadline} value={deadline}>
                  {text.deadlines[deadline]}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      <TextField
        label={text.name}
        name="name"
        autoComplete="name"
        required
        maxLength={120}
        error={errorFor('name')}
      />
      <TextField
        label={text.contact}
        name="contact"
        autoComplete="email"
        required
        maxLength={160}
        error={errorFor('contact')}
      />
      <div className="field field--full">
        <label htmlFor={`${id}-message`}>{text.message}</label>
        <textarea
          id={`${id}-message`}
          name="message"
          maxLength={4000}
          required={isMessage}
          placeholder={text.messageHint}
          aria-invalid={messageError ? true : undefined}
          aria-describedby={messageError ? `${id}-message-error` : undefined}
        />
        {messageError && (
          <p className="field__error" id={`${id}-message-error`}>
            {messageError}
          </p>
        )}
      </div>
      <AttachmentField text={text} error={errorFor('attachments')} />
      {formError && (
        <p className="field__error field--full" role="alert">
          {formError}
        </p>
      )}
      <div className="form__foot">
        <small>{text.privacy}</small>
        <button
          className="btn btn--ink btn--lg"
          type="submit"
          aria-disabled={isSending}
          aria-busy={isSending}
        >
          {isSending ? text.sending : text.send}{' '}
          {isSending ? <LoadingDots /> : <Icon name="arrow" />}
        </button>
      </div>
    </form>
  )
}
