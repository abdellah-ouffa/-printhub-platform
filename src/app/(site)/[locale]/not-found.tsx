'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { DEFAULT_LOCALE, isLocale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import { messagesFor } from '@/messages'

export default function NotFoundPage() {
  const { locale: requested } = useParams()
  const locale = typeof requested === 'string' && isLocale(requested) ? requested : DEFAULT_LOCALE
  const { notFound } = messagesFor(locale)
  return (
    <main id="content" className="message-page">
      <h1>{notFound.title}</h1>
      <p>{notFound.text}</p>
      <Link className="btn btn--ink" href={sitePath(locale)}>
        {notFound.back}
      </Link>
    </main>
  )
}
