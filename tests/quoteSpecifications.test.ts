import { afterEach, describe, expect, it, vi } from 'vitest'
import { WORKSPACE_COPY } from '@/components/admin/enquiry/copy'
import { formatQuantity } from '@/components/admin/enquiry/format'
import { CALENDAR_LOCALES, CALENDAR_OPTIONS, FIRST_WEEKDAY, LOCALES } from '@/config/locales'
import {
  businessToday,
  formatCalendarDate,
  isCalendarDate,
  preferredDateProblem,
} from '@/domains/enquiries/preferredDate'
import { QuoteRequests } from '@/domains/enquiries/QuoteRequests'
import { enquirySchema, toQuoteErrors } from '@/domains/enquiries/quoteSchema'
import { matchSelection } from '@/domains/enquiries/selection'
import { en } from '@/messages/en'
import { ar } from '@/messages/ar'
import { fr } from '@/messages/fr'

const shared = {
  submissionKey: crypto.randomUUID(),
  locale: 'fr',
  name: 'Sara Test',
  contact: 'sara@example.com',
}
const quote = { ...shared, kind: 'quote' }
const contact = { ...shared, kind: 'contact', message: 'Bonjour' }

const CASABLANCA_NOON_JUNE_14 = new Date('2027-06-14T11:00:00Z')

function outcome(input: Record<string, unknown>) {
  const result = enquirySchema.safeParse(input)
  return result.success ? result.data : toQuoteErrors(result.error)
}

function fieldValidator(name: string) {
  const rows = QuoteRequests.fields.flatMap((field) =>
    'fields' in field && field.type === 'row' ? field.fields : [field],
  )
  const field = rows.find((entry) => 'name' in entry && entry.name === name)
  if (!field || !('validate' in field) || typeof field.validate !== 'function') {
    throw new Error(`${name} has no validator`)
  }
  return field.validate as (value: unknown, options: unknown) => true | string
}

afterEach(() => {
  vi.useRealTimers()
})

describe('calendar dates', () => {
  it('accepts only real Gregorian dates written as YYYY-MM-DD', () => {
    for (const value of ['2027-01-31', '2028-02-29', '2000-02-29', '0001-01-01', '9999-12-31']) {
      expect(isCalendarDate(value)).toBe(true)
    }
    for (const value of [
      '2027-02-29',
      '2027-02-30',
      '2100-02-29',
      '2027-04-31',
      '2027-13-01',
      '2027-00-10',
      '2027-01-00',
      '0000-01-01',
      '2027-1-05',
      '27-01-05',
      ' 2027-01-05',
      '2027-01-05T00:00:00Z',
      '05/01/2027',
      '',
      20270105,
      null,
      undefined,
    ]) {
      expect(isCalendarDate(value)).toBe(false)
    }
  })

  it('takes today from the Morocco calendar, not from UTC or the browser', () => {
    expect(businessToday(new Date('2026-07-01T22:59:00Z'))).toBe('2026-07-01')
    expect(businessToday(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02')
    expect(businessToday(new Date('2026-07-02T00:30:00Z'))).toBe('2026-07-02')
  })

  it('allows today and later, and refuses past or impossible dates at intake', () => {
    const now = CASABLANCA_NOON_JUNE_14
    expect(preferredDateProblem('2027-06-14', now)).toBeNull()
    expect(preferredDateProblem('2027-06-15', now)).toBeNull()
    expect(preferredDateProblem('9999-12-31', now)).toBeNull()
    expect(preferredDateProblem('2027-06-13', now)).toBe('past-date')
    expect(preferredDateProblem('2027-06-31', now)).toBe('invalid-date')
  })

  it('shows the stored day unchanged in every admin language', () => {
    vi.stubEnv('TZ', 'Pacific/Honolulu')
    expect(formatCalendarDate('2027-01-12', 'fr')).toMatch(/^mardi 12 janvier 2027$/)
    expect(formatCalendarDate('2027-01-12', 'en')).toMatch(/^Tuesday,? 12 January 2027$/)
    expect(formatCalendarDate('2027-01-12', 'ar')).toMatch(/12.*2027/)
    expect(formatCalendarDate('2027-01-12', 'ar')).toContain('الثلاثاء')
    expect(formatCalendarDate('2027-02-30', 'fr')).toBeNull()
    vi.unstubAllEnvs()
  })

  it('uses Gregorian dates, Latin digits and Monday weeks on this runtime', () => {
    for (const locale of LOCALES) {
      const tag = CALENDAR_LOCALES[locale]
      const resolved = new Intl.DateTimeFormat(tag, CALENDAR_OPTIONS).resolvedOptions()
      expect(resolved.calendar).toBe('gregory')
      expect(resolved.numberingSystem).toBe('latn')
      const info = new Intl.Locale(tag) as Intl.Locale & {
        getWeekInfo?: () => { firstDay: number }
        weekInfo?: { firstDay: number }
      }
      const week = info.getWeekInfo?.() ?? info.weekInfo
      expect(week?.firstDay).toBe(FIRST_WEEKDAY)
    }
    for (const locale of LOCALES) expect(formatQuantity(1500, locale)).toBe('1500')
  })
})

describe('quote specifications at intake', () => {
  it('stores no quantity or date when they are left empty', () => {
    expect(outcome({ ...quote, quantity: '', preferredDate: '' })).toMatchObject({
      quantity: null,
      deadline: 'flexible',
      preferredDate: null,
    })
    expect(outcome(quote)).toMatchObject({ quantity: null, preferredDate: null })
  })

  it('accepts a positive whole quantity and nothing else', () => {
    expect(outcome({ ...quote, quantity: '500' })).toMatchObject({ quantity: 500 })
    expect(outcome({ ...quote, quantity: ' 0012 ' })).toMatchObject({ quantity: 12 })
    expect(outcome({ ...quote, quantity: '9007199254740991' })).toMatchObject({
      quantity: Number.MAX_SAFE_INTEGER,
    })
    for (const quantity of ['0', '-3', '1.5', '1,5', '1e3', '+4', 'cinq', '9007199254740992']) {
      expect(outcome({ ...quote, quantity })).toEqual([
        { field: 'quantity', code: 'invalid-quantity' },
      ])
    }
    expect(outcome({ ...quote, quantity: '1'.repeat(33) })).toEqual([
      { field: 'form', code: 'invalid-form' },
    ])
  })

  it('needs a real present or future date exactly when a precise date is chosen', () => {
    vi.useFakeTimers({ now: CASABLANCA_NOON_JUNE_14, toFake: ['Date'] })
    const specific = { ...quote, deadline: 'specific' }
    expect(outcome({ ...specific, preferredDate: '2027-06-14' })).toMatchObject({
      deadline: 'specific',
      preferredDate: '2027-06-14',
    })
    expect(outcome(specific)).toEqual([{ field: 'preferredDate', code: 'date-required' }])
    expect(outcome({ ...specific, preferredDate: '2027-06-13' })).toEqual([
      { field: 'preferredDate', code: 'past-date' },
    ])
    expect(outcome({ ...specific, preferredDate: '2027-02-30' })).toEqual([
      { field: 'preferredDate', code: 'invalid-date' },
    ])
    expect(outcome({ ...specific, preferredDate: '14/06/2027' })).toEqual([
      { field: 'preferredDate', code: 'invalid-date' },
    ])
    for (const deadline of ['flexible', 'two-weeks', 'one-month']) {
      expect(outcome({ ...quote, deadline, preferredDate: '2027-07-01' })).toEqual([
        { field: 'form', code: 'invalid-form' },
      ])
    }
  })

  it('reports contact errors before specification errors', () => {
    expect(outcome({ ...quote, name: '', quantity: '0' })).toEqual([
      { field: 'name', code: 'required' },
      { field: 'quantity', code: 'invalid-quantity' },
    ])
  })

  it.each([
    ['quantity', '500'],
    ['quantity', ''],
    ['preferredDate', '2099-01-01'],
    ['preferredDate', ''],
  ])('refuses a contact message carrying %s', (field, value) => {
    expect(outcome({ ...contact, [field]: value })).toEqual([
      { field: 'form', code: 'invalid-form' },
    ])
  })

  it('explains every new error in every site language', () => {
    for (const messages of [fr, ar, en]) {
      for (const code of [
        'product-mismatch',
        'invalid-quantity',
        'date-required',
        'invalid-date',
        'past-date',
      ] as const) {
        expect(messages.quote.errors[code]).toMatch(/\S/)
      }
    }
  })
})

describe('service and product consistency', () => {
  it('keeps a product that belongs to the chosen service', () => {
    expect(matchSelection(3, { id: 1, service: 3 })).toEqual({ service: 3, category: 1 })
  })

  it('refuses a product from another service instead of dropping it', () => {
    expect(matchSelection(10, { id: 1, service: 3 })).toBe('product-mismatch')
  })

  it('lets a product set its public service when no service was chosen', () => {
    expect(matchSelection(null, { id: 1, service: 3 })).toEqual({ service: 3, category: 1 })
  })

  it('keeps any service for a product without a public service, and no product at all', () => {
    expect(matchSelection(10, { id: 4, service: null })).toEqual({ service: 10, category: 4 })
    expect(matchSelection(10, null)).toEqual({ service: 10, category: null })
    expect(matchSelection(null, null)).toEqual({ service: null, category: null })
  })
})

describe('stored specification fields', () => {
  it('validates stored formats without re-applying the intake date range', () => {
    const date = fieldValidator('preferredDate')
    expect(date('2001-01-01', {})).toBe(true)
    expect(date(null, {})).toBe(true)
    expect(date(undefined, {})).toBe(true)
    expect(date('2027-02-30', {})).toMatch(/AAAA-MM-JJ/)
    const quantity = fieldValidator('quantity')
    expect(quantity(1, {})).toBe(true)
    expect(quantity(null, {})).toBe(true)
    for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '5']) {
      expect(quantity(value, {})).toMatch(/entière positive/)
    }
  })

  it('keeps both fields read-only for staff and out of contact messages', () => {
    const rows = QuoteRequests.fields.flatMap((field) =>
      'fields' in field && field.type === 'row' ? field.fields : [field],
    )
    for (const name of ['quantity', 'preferredDate']) {
      const field = rows.find((entry) => 'name' in entry && entry.name === name)
      expect(field && 'access' in field && field.access?.update?.({} as never)).toBe(false)
    }
  })

  it('labels the preferred date as a wish to confirm and dimensions apart from quantity', () => {
    expect(WORKSPACE_COPY.fr.preferredDate).toBe('Date souhaitée — à confirmer')
    expect(WORKSPACE_COPY.en.preferredDate).toBe('Preferred date — to be confirmed')
    expect(WORKSPACE_COPY.ar.preferredDate).toBe('التاريخ المرغوب — يحتاج إلى تأكيد')
    expect(WORKSPACE_COPY.fr.dimensions).toBe('Format ou dimensions')
    expect(WORKSPACE_COPY.en.dimensions).toBe('Format or dimensions')
    expect(WORKSPACE_COPY.ar.dimensions).toBe('المقاس أو الأبعاد')
    for (const copy of Object.values(WORKSPACE_COPY)) {
      expect(copy.quantity).toMatch(/\S/)
      expect(copy.dimensions).not.toContain(copy.quantity)
    }
  })
})
