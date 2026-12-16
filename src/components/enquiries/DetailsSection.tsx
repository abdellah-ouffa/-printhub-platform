import { useState } from 'react'
import type { Locale } from '@/config/locales'
import type { DEADLINES, QuoteErrorCode, QuoteField } from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { DeadlineField } from './DeadlineField'
import { FormSection } from './FormSection'
import { MessageField } from './MessageField'
import { TextField } from './TextField'

type DetailsSectionProps = {
  formId: string
  locale: Locale
  text: Messages['quote']
  errorFor: (field: QuoteField) => string | null
  clearError: (field: QuoteField, code: QuoteErrorCode | null) => void
}

export function DetailsSection({
  formId,
  locale,
  text,
  errorFor,
  clearError,
}: DetailsSectionProps) {
  const [deadline, setDeadline] = useState<(typeof DEADLINES)[number]>('flexible')
  const [preferredDate, setPreferredDate] = useState<string | null>(null)
  return (
    <FormSection step={2} title={text.sections.details} hint={text.sections.detailsHint}>
      <TextField
        id={`${formId}-quantity`}
        label={text.quantity}
        name="quantity"
        inputMode="numeric"
        autoComplete="off"
        maxLength={32}
        placeholder={text.quantityHint}
        error={errorFor('quantity')}
        onChange={() => clearError('quantity', null)}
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
          clearError('preferredDate', null)
        }}
        date={preferredDate}
        onDate={(next) => {
          setPreferredDate(next)
          clearError('preferredDate', null)
        }}
        dateError={errorFor('preferredDate')}
        anchor={`${formId}-preferredDate`}
      />
      <MessageField
        id={`${formId}-message`}
        label={text.message}
        hint={text.messageHint}
        required={false}
        error={errorFor('message')}
        onChange={() => clearError('message', null)}
      />
    </FormSection>
  )
}
