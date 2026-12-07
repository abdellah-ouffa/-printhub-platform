import { notFound } from 'next/navigation'
import type { Locale } from '@/config/locales'
import { isLocale } from '@/config/locales'

export type LocaleParams = { params: Promise<{ locale: string }> }
export type SlugParams = { params: Promise<{ locale: string; slug: string }> }

export function requireLocale(value: string): Locale {
  if (!isLocale(value)) notFound()
  return value
}

export async function readSlugParams(
  params: SlugParams['params'],
): Promise<{ locale: Locale; slug: string }> {
  const { locale, slug } = await params
  return { locale: requireLocale(locale), slug: decodeURIComponent(slug) }
}
