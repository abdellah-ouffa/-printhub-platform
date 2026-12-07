import type { Locale } from '@/config/locales'

const ROMAN_VALUES: [number, string][] = [
  [10, 'x'],
  [9, 'ix'],
  [5, 'v'],
  [4, 'iv'],
  [1, 'i'],
]

export function toRoman(value: number): string {
  const step = ROMAN_VALUES.find(([size]) => size <= value)
  return step ? step[1] + toRoman(value - step[0]) : ''
}

export function serviceNumeral(index: number, locale: Locale): string {
  const position = index + 1
  return locale === 'ar' ? `${position.toLocaleString('ar-EG')}.` : `${toRoman(position)}.`
}
