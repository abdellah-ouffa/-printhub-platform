import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'

const HEADER_SOURCES = [300, 450, 600]
  .map((width) => `/brand/printhub-logo-engraved-header-${width}.webp ${width}w`)
  .join(', ')

export function Logo({
  locale,
  label,
  className = 'logo',
}: {
  locale: Locale
  label: string
  className?: string
}) {
  return (
    <Link className={className} href={sitePath(locale)} aria-label={`PrintHub, ${label}`}>
      <img
        src="/brand/printhub-logo-engraved-header-450.webp"
        srcSet={HEADER_SOURCES}
        sizes="(max-width: 760px) 108px, 144px"
        width={144}
        height={48}
        alt="PrintHub"
      />
    </Link>
  )
}
