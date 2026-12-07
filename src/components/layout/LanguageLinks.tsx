import { LOCALES, LOCALE_NAMES, type Locale } from '@/config/locales'
import type { LocalizedPaths } from '@/config/routes'

type LanguageLinksProps = {
  locale: Locale
  paths: LocalizedPaths
  className: string
  label: string
}

export function LanguageLinks({ locale, paths, className, label }: LanguageLinksProps) {
  return (
    <div className={className} role="group" aria-label={label}>
      {LOCALES.map((target) => (
        <a
          key={target}
          href={paths[target]}
          lang={target}
          hrefLang={target}
          dir={target === 'ar' ? 'rtl' : undefined}
          aria-current={target === locale ? 'true' : undefined}
        >
          {LOCALE_NAMES[target].short}
        </a>
      ))}
    </div>
  )
}
