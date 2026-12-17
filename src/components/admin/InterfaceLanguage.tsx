'use client'

import { useTranslation } from '@payloadcms/ui'
import { useId, useState, type ChangeEvent } from 'react'
import { LOCALE_NAMES, LOCALES, isLocale, type Locale } from '@/config/locales'

const LABELS: Record<Locale, string> = {
  fr: 'Langue de l’interface',
  ar: 'لغة الواجهة',
  en: 'Interface language',
}

export function InterfaceLanguage() {
  const { i18n, switchLanguage } = useTranslation()
  const id = useId()
  const [pending, setPending] = useState(false)
  const current: Locale = isLocale(i18n.language) ? i18n.language : 'fr'

  async function change(event: ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value
    if (!switchLanguage || !isLocale(next) || next === current) return
    setPending(true)
    try {
      await switchLanguage(next)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="printhub-interface-language" data-pending={pending || undefined}>
      <label htmlFor={id}>{LABELS[current]}</label>
      <select id={id} value={current} onChange={change} disabled={pending} aria-busy={pending}>
        {LOCALES.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {LOCALE_NAMES[locale].full}
          </option>
        ))}
      </select>
    </div>
  )
}
