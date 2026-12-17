'use client'

import { useId, useState, useSyncExternalStore } from 'react'
import type { Locale } from '@/config/locales'
import type { QuoteField } from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { fill } from '@/messages/fill'
import { Icon } from '../Icon'
import { LoadingDots } from '../LoadingDots'
import { FormTrap } from '../forms/FormTrap'
import { prepareForm } from '../forms/protectedPost'
import { AttachmentField } from './AttachmentField'
import { DetailsSection } from './DetailsSection'
import { ErrorSummary, summaryEntries } from './ErrorSummary'
import { FormSection } from './FormSection'
import { MessageField } from './MessageField'
import { ProductChoice } from './ProductChoice'
import { ProjectChoice } from './ProjectChoice'
import { QuoteSent } from './QuoteSent'
import { ServiceChoice } from './ServiceChoice'
import { TextField } from './TextField'
import { useCustomerPrefill } from './useCustomerPrefill'
import {
  useQuoteSelection,
  type QuoteOption,
  type QuoteService,
  type SelectionChange,
} from './useQuoteSelection'
import { useQuoteSubmission } from './useQuoteSubmission'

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

function reveal(field: Element | null): void {
  if (!(field instanceof HTMLElement)) return
  field.focus({ preventScroll: true })
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  field.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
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
  const formRef = useCustomerPrefill()
  const [files, setFiles] = useState<File[]>([])
  const { submission, summary, submit, replaceError, reset } = useQuoteSubmission(files)
  const selection = useQuoteSelection({
    services,
    categories,
    initialService,
    initialCategory,
    initialImage,
  })

  if (submission.state === 'sent') {
    const startAgain = () => {
      setFiles([])
      reset()
    }
    return <QuoteSent text={text} reference={submission.reference} onAnother={startAgain} />
  }

  const errorFor = (field: QuoteField): string | null => {
    const error = submission.errors.find((entry) => entry.field === field)
    return error ? text.errors[error.code] : null
  }
  const entries = summaryEntries(submission.errors, text.errors, id, isMessage)
  const isSending = submission.state === 'sending'
  const contactFields = (
    <>
      <TextField
        id={`${id}-name`}
        label={text.name}
        name="name"
        autoComplete="name"
        required
        maxLength={120}
        error={errorFor('name')}
        onChange={() => replaceError('name', null)}
      />
      <TextField
        id={`${id}-contact`}
        label={text.contact}
        name="contact"
        autoComplete="email"
        required
        maxLength={160}
        error={errorFor('contact')}
        onChange={() => replaceError('contact', null)}
      />
    </>
  )
  const attachmentField = (
    <AttachmentField
      id={`${id}-attachments`}
      locale={locale}
      text={text}
      files={files}
      onChange={(next) => {
        setFiles(next)
        replaceError('attachments', null)
      }}
      error={errorFor('attachments')}
    />
  )

  return (
    <form
      ref={formRef}
      className={isMessage ? 'form' : 'form form--quote'}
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
      <p className="visually-hidden" role="status">
        {isSending ? text.sending : ''}
      </p>
      <div className="form__head">
        <h3>{text.title}</h3>
        <span>{text.required}</span>
      </div>
      {entries.length > 0 && (
        <ErrorSummary
          ref={summary}
          title={text.errorSummary}
          entries={entries}
          onSelect={(field) => {
            const form = summary.current?.closest('form')
            if (form) reveal(fieldNamed(form, field))
          }}
        />
      )}
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="kind" value={isMessage ? 'contact' : 'quote'} />
      <fieldset className="form__fields" disabled={isSending}>
        {isMessage ? (
          <>
            <ServiceChoice
              label={text.projectType}
              services={services}
              selected={selection.service}
              onSelect={selection.chooseService}
            />
            {contactFields}
            <MessageField
              id={`${id}-message`}
              label={text.message}
              hint={text.messageHint}
              required
              error={errorFor('message')}
              onChange={() => replaceError('message', null)}
            />
            {attachmentField}
          </>
        ) : (
          <>
            <FormSection step={1} title={text.sections.project} hint={text.sections.projectHint}>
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
                anchor={`${id}-category`}
              />
            </FormSection>
            <DetailsSection
              formId={id}
              locale={locale}
              text={text}
              errorFor={errorFor}
              clearError={replaceError}
            />
            <FormSection step={3} title={text.sections.contact} hint={text.sections.contactHint}>
              {contactFields}
              {attachmentField}
            </FormSection>
          </>
        )}
      </fieldset>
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
