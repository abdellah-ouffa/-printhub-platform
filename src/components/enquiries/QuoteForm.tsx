'use client'

import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Locale } from '@/config/locales'
import {
  type DEADLINES,
  type QuoteError,
  type QuoteErrorCode,
  type QuoteField,
} from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { LoadingDots } from '../LoadingDots'
import { AttachmentField } from './AttachmentField'
import { DeadlineField } from './DeadlineField'
import { sendQuote } from './sendQuote'
import { submissionContent } from './submissionContent'
import { FormTrap } from '../forms/FormTrap'
import { prepareForm } from '../forms/protectedPost'
import { ProductChoice } from './ProductChoice'
import { ProjectChoice } from './ProjectChoice'
import { ServiceChoice } from './ServiceChoice'
import { TextField } from './TextField'
import { useCustomerPrefill } from './useCustomerPrefill'
import {
  useQuoteSelection,
  type QuoteOption,
  type QuoteService,
  type SelectionChange,
} from './useQuoteSelection'

type QuoteFormProps = {
  locale: Locale
  text: Messages['quote']
  services: QuoteService[]
  categories?: QuoteOption[]
  initialService?: number | null
  initialCategory?: number | null
  initialImage?: number | null
  isMessage?: boolean
}
type Submission =
  | { state: 'editing'; errors: QuoteError[] }
  | { state: 'sending'; errors: QuoteError[] }
  | { state: 'sent'; reference: string }

type Attempt = { key: string; content: string }

const NOT_SUBMITTED: Submission = { state: 'editing', errors: [] }

const subscribeToNothing = () => () => {}

function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  )
}

function fieldNamed(form: HTMLFormElement, name: string): Element | null {
  const marked = form.querySelector<HTMLElement>(`[data-field="${name}"]`)
  if (marked) return marked
  const named = form.elements.namedItem(name)
  if (!(named instanceof RadioNodeList)) return named
  const choices = [...named].filter((entry) => entry instanceof HTMLInputElement)
  return choices.find((entry) => entry.checked) ?? choices[0] ?? null
}

function focusAfterRefusal(form: HTMLFormElement, errors: QuoteError[]): void {
  const name = errors[0]?.field
  const field = name ? fieldNamed(form, name) : null
  if (field instanceof HTMLElement) field.focus()
  if (!form.contains(document.activeElement)) {
    form.querySelector<HTMLButtonElement>('button[type="submit"]')?.focus()
  }
}

function announcement(text: Messages['quote'], change: SelectionChange | null): string {
  if (!change) return ''
  if (change.kind === 'image-removed') return text.imageRemoved
  return fill(text.productRemoved, { product: change.product, service: change.service })
}

export function QuoteForm({
  locale,
  text,
  services,
  categories = [],
  initialService = null,
  initialCategory = null,
  initialImage = null,
  isMessage = false,
}: QuoteFormProps) {
  const id = useId()
  const hydrated = useHydrated()
  const inFlight = useRef(false)
  const attempt = useRef<Attempt | null>(null)
  const formRef = useCustomerPrefill()
  const [submission, setSubmission] = useState<Submission>(NOT_SUBMITTED)
  const [deadline, setDeadline] = useState<(typeof DEADLINES)[number]>('flexible')
  const [preferredDate, setPreferredDate] = useState<string | null>(null)
  const selection = useQuoteSelection({
    services,
    categories,
    initialService,
    initialCategory,
    initialImage,
  })

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (inFlight.current) return
    inFlight.current = true
    const form = event.currentTarget
    const data = new FormData(form)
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
    focusAfterRefusal(form, response.errors)
  }

  const replaceError = (field: QuoteField, code: QuoteErrorCode | null) =>
    setSubmission((current) => {
      if (current.state === 'sent') return current
      const kept = current.errors.filter((entry) => entry.field !== field)
      if (!code && kept.length === current.errors.length) return current
      return { ...current, errors: code ? [...kept, { field, code }] : kept }
    })

  const startAgain = () => {
    setDeadline('flexible')
    setPreferredDate(null)
    setSubmission(NOT_SUBMITTED)
  }

  if (submission.state === 'sent') {
    return (
      <div className="form form--sent" role="status">
        <h3>{text.sentTitle}</h3>
        <p>{fill(text.sentText, { reference: submission.reference })}</p>
        <button className="btn btn--line" type="button" onClick={startAgain}>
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
      method="post"
      encType="multipart/form-data"
      onSubmit={submit}
      onFocus={() => prepareForm('quote')}
      noValidate
    >
      <FormTrap />
      <p className="visually-hidden" role="status">
        {announcement(text, selection.change)}
      </p>
      <div className="form__head">
        <h3>{text.title}</h3>
        <span>{text.required}</span>
      </div>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="kind" value={isMessage ? 'contact' : 'quote'} />
      <fieldset className="form__fields" disabled={isSending}>
        {isMessage ? (
          <ServiceChoice
            label={text.projectType}
            services={services}
            selected={selection.service}
            onSelect={selection.chooseService}
          />
        ) : (
          <>
            <ProjectChoice
              text={text}
              services={services}
              selected={selection.service}
              unsure={selection.unsure}
              onSelect={selection.chooseService}
            />
            <ProductChoice
              text={text}
              products={selection.products}
              hasCatalogue={categories.length > 0}
              category={selection.category}
              image={selection.image}
              onChoose={selection.chooseCategory}
              onRemoveImage={selection.removeImage}
              error={errorFor('category')}
            />
            <TextField
              label={text.quantity}
              name="quantity"
              inputMode="numeric"
              autoComplete="off"
              maxLength={32}
              placeholder={text.quantityHint}
              error={errorFor('quantity')}
              onChange={() => replaceError('quantity', null)}
            />
            <TextField
              label={text.dimensions}
              name="dimensions"
              maxLength={200}
              placeholder={text.dimensionsHint}
            />
            <DeadlineField
              locale={locale}
              text={text}
              deadline={deadline}
              onDeadline={(next) => {
                setDeadline(next)
                replaceError('preferredDate', null)
              }}
              date={preferredDate}
              onDate={(next) => {
                setPreferredDate(next)
                replaceError('preferredDate', null)
              }}
              dateError={errorFor('preferredDate')}
            />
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
      </fieldset>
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
          disabled={!hydrated}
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
