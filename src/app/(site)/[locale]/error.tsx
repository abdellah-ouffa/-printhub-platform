'use client'

import { useParams } from 'next/navigation'
import { DEFAULT_LOCALE, isLocale } from '@/config/locales'
import { messagesFor } from '@/messages'

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { locale: requested } = useParams()
  const locale = typeof requested === 'string' && isLocale(requested) ? requested : DEFAULT_LOCALE
  const { failure } = messagesFor(locale)
  return (
    <main id="content" className="message-page" role="alert">
      <h1>{failure.title}</h1>
      <p>{failure.text}</p>
      <button className="btn btn--ink" type="button" onClick={reset}>
        {failure.retry}
      </button>
    </main>
  )
}
