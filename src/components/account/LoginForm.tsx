'use client'

import Link from 'next/link'
import { useRef, useState, type FormEvent } from 'react'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import { loginSchema } from '@/domains/customers/customerSchemas'
import type { Messages } from '@/messages'
import { TextField } from '../enquiries/TextField'
import { LoadingDots } from '../LoadingDots'
import { messageForError } from './accountErrors'
import { PasswordField } from './PasswordField'
import { sendAccount } from './sendAccount'
import { prepareForm } from '@/components/forms/protectedPost'

type LoginFormProps = { locale: Locale; text: Messages['account']; onSignedIn: () => void }

export function LoginForm({ locale, text, onSignedIn }: LoginFormProps) {
  const form = useRef<HTMLFormElement>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSending) return
    const fields = new FormData(event.currentTarget)
    const validation = loginSchema.safeParse({
      email: String(fields.get('email') ?? ''),
      password: String(fields.get('password') ?? ''),
    })
    if (!validation.success) {
      setProblem(text.errors.invalidCredentials)
      return
    }
    setProblem(null)
    setIsSending(true)
    const result = await sendAccount('login', validation.data)
    if ('status' in result) return onSignedIn()
    setIsSending(false)
    setProblem(messageForError(result.error, text))
    form.current?.querySelector<HTMLInputElement>('input[name="password"]')?.select()
  }

  return (
    <form
      ref={form}
      className="signup__form"
      onSubmit={submit}
      onFocus={() => prepareForm('login')}
      noValidate
    >
      <p
        className="form-status signup__summary"
        role="alert"
        data-kind={problem ? 'error' : undefined}
      >
        {problem}
      </p>
      <TextField
        label={text.email}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        dir="ltr"
        maxLength={160}
      />
      <PasswordField text={text} autoComplete="current-password" />
      <details className="signup__forgot">
        <summary>{text.forgot}</summary>
        <p>
          {text.forgotHelp}{' '}
          <Link className="textlink" href={sitePath(locale, 'contact')}>
            {text.contact}
          </Link>
        </p>
      </details>
      <button
        className="btn btn--ink btn--lg signup__submit"
        type="submit"
        aria-disabled={isSending}
        aria-busy={isSending}
      >
        {text.signIn}
        {isSending && <LoadingDots />}
      </button>
    </form>
  )
}
