import '@/styles/fonts-arabic.css'
import '@/styles/site.css'
import '@/styles/application.css'
import '@/styles/contact.css'
import '@/styles/quote.css'
import '@/styles/products.css'
import '@/styles/search.css'
import '@/styles/loading.css'
import '@/styles/services.css'
import '@/styles/account.css'
import type { Viewport } from 'next'
import type { ReactNode } from 'react'
import { preload } from 'react-dom'
import { MotionPreference } from '@/components/MotionPreference'
import { directionOf } from '@/config/locales'
import { fontVariables } from './fonts'
import { requireLocale, type LocaleParams } from './pageLocale'

export const dynamic = 'force-dynamic'

export const viewport: Viewport = { themeColor: '#f3e7dd', colorScheme: 'light' }

const ARABIC_CRITICAL_FONTS = ['/fonts/naskh-arabic-500.woff2', '/fonts/plex-arabic-400.woff2']

type LocaleLayoutProps = LocaleParams & { children: ReactNode }

export default async function LocaleLayout({ params, children }: LocaleLayoutProps) {
  const locale = requireLocale((await params).locale)
  if (locale === 'ar') {
    for (const file of ARABIC_CRITICAL_FONTS) {
      preload(file, { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
    }
  }
  return (
    <html lang={locale} dir={directionOf(locale)} className={fontVariables}>
      <body>
        <MotionPreference />
        {children}
      </body>
    </html>
  )
}
