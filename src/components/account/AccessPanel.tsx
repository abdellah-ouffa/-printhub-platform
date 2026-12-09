'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import type { Locale } from '@/config/locales'
import type { Messages } from '@/messages'
import { InkDots } from '../InkDots'
import { LoginForm } from './LoginForm'
import { CheckMark, GoogleMark } from './marks'
import { SignupForm } from './SignupForm'

export type AccessMode = 'signup' | 'login'

type AccessPanelProps = {
  locale: Locale
  text: Messages['account']
  accountPath: string
  googleHref: string | null
  hasGoogleFailed: boolean
  initialMode: AccessMode
}

const MODES: readonly AccessMode[] = ['signup', 'login']

export function AccessPanel({
  locale,
  text,
  accountPath,
  googleHref,
  hasGoogleFailed,
  initialMode,
}: AccessPanelProps) {
  const [mode, setMode] = useState<AccessMode>(initialMode)
  const tabs = useRef<Record<AccessMode, HTMLButtonElement | null>>({ signup: null, login: null })
  const isSignup = mode === 'signup'

  const choose = (next: AccessMode) => {
    setMode(next)
    window.history.replaceState(
      null,
      '',
      next === 'login' ? `${accountPath}?mode=login` : accountPath,
    )
  }

  const moveWithKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const next = mode === 'signup' ? 'login' : 'signup'
    choose(next)
    tabs.current[next]?.focus()
  }

  const enter = () => window.location.assign(isSignup ? `${accountPath}?welcome=1` : accountPath)

  return (
    <div className="wrap signup__grid">
      <aside className="signup__intro">
        <p className="caps">
          <InkDots />
          {text.kicker}
        </p>
        <h1>
          {isSignup ? text.signupTitle : text.loginTitle}{' '}
          <em>{isSignup ? text.signupAccent : text.loginAccent}</em>
        </h1>
        <p className="signup__lead">{text.lead}</p>
        <ul className="signup__benefits" role="list">
          {text.benefits.map((benefit) => (
            <li key={benefit}>
              <CheckMark />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
        <p className="signup__note">{text.privacy}</p>
      </aside>
      <section className="signup__card" aria-label={text.kicker}>
        <div className="access-tabs" role="tablist" data-mode={mode}>
          {MODES.map((tab) => (
            <button
              key={tab}
              ref={(button) => {
                tabs.current[tab] = button
              }}
              type="button"
              role="tab"
              id={`access-tab-${tab}`}
              aria-selected={mode === tab}
              aria-controls="access-panel"
              tabIndex={mode === tab ? 0 : -1}
              onClick={() => choose(tab)}
              onKeyDown={moveWithKeys}
            >
              {tab === 'signup' ? text.signupTab : text.loginTab}
            </button>
          ))}
        </div>
        <div
          key={mode}
          className="access-panel"
          role="tabpanel"
          id="access-panel"
          aria-labelledby={`access-tab-${mode}`}
        >
          <p className="access-panel__hint">{isSignup ? text.signupHint : text.loginHint}</p>
          {hasGoogleFailed && (
            <p className="form-status signup__summary" data-kind="error" role="alert">
              {text.googleFailed}
            </p>
          )}
          {googleHref && (
            <>
              <a className="google-btn" href={googleHref}>
                <GoogleMark />
                <span>{text.google}</span>
              </a>
              <p className="signup__divider">
                <span>{text.orEmail}</span>
              </p>
            </>
          )}
          {isSignup ? (
            <SignupForm locale={locale} text={text} onSignedIn={enter} />
          ) : (
            <LoginForm locale={locale} text={text} onSignedIn={enter} />
          )}
          <p className="signup__login">
            {isSignup ? text.haveAccount : text.noAccount}{' '}
            <button
              type="button"
              className="textlink"
              onClick={() => choose(isSignup ? 'login' : 'signup')}
            >
              {isSignup ? text.signIn : text.signupTab}
            </button>
          </p>
        </div>
      </section>
    </div>
  )
}
