'use client'

import { useState, type FormEvent } from 'react'
import type { Locale } from '@/config/locales'
import { newsletterSchema } from '@/domains/community/communitySchemas'
import type { Messages } from '@/messages'
import { LoadingDots } from '../LoadingDots'
import { FormTrap } from '../forms/FormTrap'
import { prepareForm } from '../forms/protectedPost'
import { postJson } from './postJson'

type Status = { kind: 'error' | 'success'; message: string } | null
type NewsletterFormProps = { locale: Locale; text: Messages['newsletter'] }

export function NewsletterForm({ locale, text }: NewsletterFormProps) {
  const [status, setStatus] = useState<Status>(null)
  const [isSending, setIsSending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSending) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const input = { email: fields.get('email'), consent: fields.has('consent'), locale }
    const website = fields.get('website') ?? ''
    const validation = newsletterSchema.safeParse(input)
    if (!validation.success) {
      const isEmailWrong = validation.error.issues.some((issue) => issue.path[0] === 'email')
      setStatus({ kind: 'error', message: isEmailWrong ? text.invalidEmail : text.consentRequired })
      return
    }
    setIsSending(true)
    const isSaved = await postJson('newsletter', { ...validation.data, website })
    setIsSending(false)
    setStatus(
      isSaved ? { kind: 'success', message: text.saved } : { kind: 'error', message: text.failed },
    )
    if (isSaved) form.reset()
  }

  return (
    <form
      className="newsletter"
      onSubmit={submit}
      onFocus={() => prepareForm('newsletter')}
      noValidate
    >
      <FormTrap />
      <div className="newsletter__row">
        <label className="visually-hidden" htmlFor="newsletter-email">
          {text.email}
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          placeholder="nom@exemple.ma"
          aria-describedby="newsletter-status"
        />
        <button
          className="btn btn--ink"
          type="submit"
          aria-disabled={isSending}
          aria-busy={isSending}
        >
          {text.subscribe}
          {isSending && <LoadingDots />}
        </button>
      </div>
      <label className="check">
        <input type="checkbox" name="consent" />
        <span>{text.consent}</span>
      </label>
      <p className="form-status" id="newsletter-status" role="status" data-kind={status?.kind}>
        {status?.message}
      </p>
    </form>
  )
}
