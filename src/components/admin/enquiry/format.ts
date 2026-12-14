import { BUSINESS_TIME_ZONE, CALENDAR_LOCALES, CALENDAR_OPTIONS } from '@/config/locales'
import type { AdminLanguage } from './copy'

const REGIONAL: Record<AdminLanguage, string> = CALENDAR_LOCALES

export function formatDateTime(value: string, language: AdminLanguage): string {
  return new Intl.DateTimeFormat(REGIONAL[language], {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(value))
}

export function formatQuantity(value: number, language: AdminLanguage): string {
  return new Intl.NumberFormat(REGIONAL[language], {
    numberingSystem: CALENDAR_OPTIONS.numberingSystem,
    maximumFractionDigits: 0,
    useGrouping: false,
  }).format(value)
}

export function formatSize(bytes: number | null, language: AdminLanguage): string | null {
  if (bytes === null || !Number.isFinite(bytes)) return null
  const megabytes = bytes >= 1024 * 1024
  return new Intl.NumberFormat(REGIONAL[language], {
    style: 'unit',
    unit: megabytes ? 'megabyte' : 'kilobyte',
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  }).format(megabytes ? bytes / (1024 * 1024) : Math.max(bytes / 1024, 0.1))
}

const TYPE_NAMES: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
}

export function typeName(mimeType: string | null): string | null {
  return mimeType ? (TYPE_NAMES[mimeType] ?? mimeType) : null
}

export function paragraphsOf(text: string): string[] {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .filter((paragraph) => paragraph.trim().length > 0)
}

export function telHref(value: string): string {
  return `tel:${value.replace(/[^\d+]/g, '')}`
}

export function mailHref(value: string): string {
  return `mailto:${encodeURIComponent(value.trim()).replace('%40', '@')}`
}
