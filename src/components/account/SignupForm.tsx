'use client'

import { useRef, useState, type FormEvent } from 'react'
import type { Locale } from '@/config/locales'
import { checkSignup, type SignupField } from '@/domains/customers/customerSchemas'
import type { Messages } from '@/messages'
import { TextField } from '../enquiries/TextField'
import { LoadingDots } from '../LoadingDots'
import { fieldError, focusFirstInvalid, messageForError } from './accountErrors'
import { PasswordField } from './PasswordField'
import { sendAccount } from './sendAccount'
import { FormTrap } from '@/components/forms/FormTrap'
import { prepareForm } from '@/components/forms/protectedPost'
import { useIsHydrated } from '../hooks/useIsHydrated'

type AccountType = 'person' | 'company'
type SignupFormProps = { locale: Locale; text: Messages['account']; onSignedIn: () => void }

const value = (fields: FormData, name: string) => String(fields.get(name) ?? '')

export function SignupForm({ locale, text, onSignedIn }: SignupFormProps) {
  const isHydrated = useIsHydrated()
  const form = useRef<HTMLFormElement>(null)
  const [accountType, setAccountType] = useState<AccountType>('person')
  const [invalid, setInvalid] = useState<SignupField[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)
  const errorFor = (field: SignupField) => fieldError(invalid, field, text)

  const fail = (fields: SignupField[], message: string) => {
    setInvalid(fields)
    setProblem(message)
    focusFirstInvalid(form.current)
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSending) return
    const fields = new FormData(event.currentTarget)
    const validation = checkSignup({
      accountType,
      company: value(fields, 'company'),
      name: value(fields, 'name'),
      email: value(fields, 'email'),
      phone: value(fields, 'phone'),
      password: value(fields, 'password'),
      terms: fields.has('terms'),
      newsletter: fields.has('newsletter'),
      website: value(fields, 'website'),
      locale,
    })
    if (!validation.success) return fail(validation.fields, text.errors.summary)
    setInvalid([])
    setProblem(null)
    setIsSending(true)
    const result = await sendAccount('signup', validation.data)
    if ('status' in result) return onSignedIn()
    setIsSending(false)
    fail(result.fields ?? [], messageForError(result.error, text))
  }

  return (
    <form
      ref={form}
      className="signup__form"
      onSubmit={submit}
      onFocus={() => prepareForm('signup')}
      noValidate
    >
      <p
        className="form-status signup__summary"
        role="alert"
        data-kind={problem ? 'error' : undefined}
      >
        {problem}
      </p>
      <fieldset className="account-type" disabled={!isHydrated}>
        <legend>{text.youAre}</legend>
        <div className="segmented" data-choice={accountType}>
          {(['person', 'company'] as const).map((type) => (
            <span key={type}>
              <input
                type="radio"
                name="accountType"
                id={`signup-${type}`}
                value={type}
                checked={accountType === type}
                onChange={() => setAccountType(type)}
              />
              <label htmlFor={`signup-${type}`}>{text[type]}</label>
            </span>
          ))}
        </div>
      </fieldset>
      {accountType === 'company' && (
        <div className="signup__reveal">
          <TextField
            label={text.companyName}
            name="company"
            autoComplete="organization"
            maxLength={160}
            error={errorFor('company')}
          />
        </div>
      )}
      <TextField
        label={text.name}
        name="name"
        autoComplete="name"
        maxLength={120}
        error={errorFor('name')}
      />
      <TextField
        label={text.email}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        dir="ltr"
        maxLength={160}
        error={errorFor('email')}
      />
      <TextField
        label={`${text.phone} ${text.optional}`}
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        dir="ltr"
        maxLength={32}
        error={errorFor('phone')}
      />
      <PasswordField
        text={text}
        autoComplete="new-password"
        showRules
        error={errorFor('password')}
      />
      <div className="field">
        <label className="check">
          <input
            type="checkbox"
            name="terms"
            aria-invalid={errorFor('terms') ? true : undefined}
            aria-describedby={errorFor('terms') ? 'signup-terms-error' : undefined}
          />
          <span>{text.terms}</span>
        </label>
        {errorFor('terms') && (
          <p className="field__error" id="signup-terms-error">
            {errorFor('terms')}
          </p>
        )}
      </div>
      <label className="check">
        <input type="checkbox" name="newsletter" />
        <span>{text.newsletter}</span>
      </label>
      <FormTrap />
      <button
        className="btn btn--ink btn--lg signup__submit"
        type="submit"
        disabled={!isHydrated}
        aria-disabled={!isHydrated || isSending}
        aria-busy={isSending}
      >
        {text.create}
        {isSending && <LoadingDots />}
      </button>
    </form>
  )
}
