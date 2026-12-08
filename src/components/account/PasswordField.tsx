'use client'

import { useId, useState } from 'react'
import { PASSWORD_RULES, type PasswordRule } from '@/domains/customers/customerSchemas'
import type { Messages } from '@/messages'
import { CheckMark } from './marks'

type PasswordFieldProps = {
  text: Messages['account']
  autoComplete: 'new-password' | 'current-password'
  showRules?: boolean
  error?: string | null
}

const RULES = Object.keys(PASSWORD_RULES) as PasswordRule[]

export function PasswordField({
  text,
  autoComplete,
  showRules = false,
  error,
}: PasswordFieldProps) {
  const id = useId()
  const [isVisible, setIsVisible] = useState(false)
  const [value, setValue] = useState('')
  const describedBy = [showRules && `${id}-rules`, error && `${id}-error`].filter(Boolean)

  return (
    <div className="field">
      <label htmlFor={id}>{text.password}</label>
      <div className="password">
        <input
          id={id}
          name="password"
          type={isVisible ? 'text' : 'password'}
          autoComplete={autoComplete}
          maxLength={128}
          dir="ltr"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy.join(' ') || undefined}
        />
        <button
          className="password__toggle"
          type="button"
          aria-controls={id}
          aria-label={isVisible ? text.hideLabel : text.showLabel}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          {isVisible ? text.hide : text.show}
        </button>
      </div>
      {showRules && (
        <ul className="password__rules" id={`${id}-rules`} role="list">
          {RULES.map((rule) => (
            <li key={rule} className={PASSWORD_RULES[rule](value) ? 'is-met' : undefined}>
              <CheckMark />
              {text.rules[rule]}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
