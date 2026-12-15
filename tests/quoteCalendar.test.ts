import { describe, expect, it } from 'vitest'
import {
  clampDate,
  dayNumber,
  isSelectableDate,
  keyTarget,
  LAST_CALENDAR_DATE,
  monthGrid,
  monthTitle,
  shiftDays,
  shiftMonths,
  weekdayNames,
  weekEnd,
  weekStart,
} from '@/domains/enquiries/calendar'
import { readQuantity } from '@/domains/enquiries/quoteSchema'
import { ar } from '@/messages/ar'
import { en } from '@/messages/en'
import { fr } from '@/messages/fr'

describe('calendar month grid', () => {
  it.each([
    ['2027-02-10', 28, 0],
    ['2028-02-10', 29, 1],
    ['2027-04-10', 30, 3],
    ['2027-03-10', 31, 0],
  ])('lays out %s with %i days, Monday first, after %i blanks', (date, days, blanks) => {
    const weeks = monthGrid(date)
    const cells = weeks.flat()
    expect(weeks.every((week) => week.length === 7)).toBe(true)
    expect(cells.filter(Boolean)).toHaveLength(days)
    expect(cells.findIndex(Boolean)).toBe(blanks)
    expect(cells.find(Boolean)).toBe(`${date.slice(0, 7)}-01`)
  })

  it('puts every day under its own weekday column', () => {
    const weeks = monthGrid('2027-01-15')
    const column = (iso: string) => weeks.find((week) => week.includes(iso))!.indexOf(iso)
    expect(column('2027-01-04')).toBe(0)
    expect(column('2027-01-10')).toBe(6)
    expect(column('2027-01-31')).toBe(6)
  })
})

describe('calendar moves', () => {
  it('crosses month and year ends by days', () => {
    expect(shiftDays('2027-01-31', 1)).toBe('2027-02-01')
    expect(shiftDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(shiftDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(shiftDays('9999-12-31', 1)).toBe(LAST_CALENDAR_DATE)
  })

  it('keeps the day when changing month, or uses the last day of a shorter month', () => {
    expect(shiftMonths('2027-01-31', 1)).toBe('2027-02-28')
    expect(shiftMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(shiftMonths('2027-03-31', -1)).toBe('2027-02-28')
    expect(shiftMonths('2028-02-29', 12)).toBe('2029-02-28')
    expect(shiftMonths('2027-12-15', 1)).toBe('2028-01-15')
    expect(shiftMonths('9999-12-15', 1)).toBe(LAST_CALENDAR_DATE)
  })

  it('finds the Monday and Sunday of a week', () => {
    expect(weekStart('2027-01-14')).toBe('2027-01-11')
    expect(weekEnd('2027-01-14')).toBe('2027-01-17')
    expect(weekStart('2027-01-11')).toBe('2027-01-11')
    expect(weekEnd('2027-01-17')).toBe('2027-01-17')
  })

  it.each([
    [{ key: 'ArrowRight' }, '2027-01-15'],
    [{ key: 'ArrowLeft' }, '2027-01-13'],
    [{ key: 'ArrowRight', rtl: true }, '2027-01-13'],
    [{ key: 'ArrowLeft', rtl: true }, '2027-01-15'],
    [{ key: 'ArrowDown' }, '2027-01-21'],
    [{ key: 'ArrowUp' }, '2027-01-07'],
    [{ key: 'Home' }, '2027-01-11'],
    [{ key: 'End' }, '2027-01-17'],
    [{ key: 'PageDown' }, '2027-02-14'],
    [{ key: 'PageUp' }, '2026-12-14'],
    [{ key: 'PageDown', shiftKey: true }, '2028-01-14'],
    [{ key: 'PageUp', shiftKey: true }, '2026-01-14'],
    [{ key: 'a' }, null],
  ])('maps %o from 2027-01-14 to %s', (press, expected) => {
    expect(keyTarget('2027-01-14', press)).toBe(expected)
  })

  it('never goes before the first selectable day', () => {
    expect(clampDate('2027-01-02', '2027-01-05')).toBe('2027-01-05')
    expect(clampDate('2027-01-09', '2027-01-05')).toBe('2027-01-09')
    expect(isSelectableDate('2027-01-05', '2027-01-05')).toBe(true)
    expect(isSelectableDate('2027-01-04', '2027-01-05')).toBe(false)
    expect(isSelectableDate('2027-02-30', '2027-01-05')).toBe(false)
  })
})

describe('calendar labels', () => {
  it('names months and weekdays in each language with Latin digits, Monday first', () => {
    expect(monthTitle('2027-01-14', 'fr')).toBe('janvier 2027')
    expect(monthTitle('2027-01-14', 'en')).toBe('January 2027')
    expect(monthTitle('2027-01-14', 'ar')).toMatch(/^يناير 2027$/)
    expect(dayNumber('2027-01-04', 'ar')).toBe('4')
    expect(weekdayNames('fr')[0]?.long).toBe('lundi')
    expect(weekdayNames('en')[0]?.long).toBe('Monday')
    expect(weekdayNames('en')[6]?.long).toBe('Sunday')
    expect(weekdayNames('ar')[0]?.long).toBe('الاثنين')
  })

  it('says the date is a preference PrintHub confirms, in every language', () => {
    expect(fr.quote.date.note).toBe('Date souhaitée, sous réserve de confirmation par PrintHub.')
    expect(en.quote.date.note).toBe('Preferred date, subject to PrintHub confirmation.')
    expect(ar.quote.date.note).toContain('PrintHub')
    for (const text of [fr, en, ar]) {
      expect(text.quote.deadlines.specific).not.toMatch(/message|رسالة/i)
    }
  })
})

describe('quantity reading shared by the form and the server', () => {
  it.each([
    ['', null],
    ['   ', null],
    [undefined, null],
    ['500', 500],
    [' 1200 ', 1200],
    ['0', 'invalid'],
    ['-3', 'invalid'],
    ['2.5', 'invalid'],
    ['1 000', 'invalid'],
    ['12a', 'invalid'],
    ['9007199254740991', 9007199254740991],
    ['9007199254740992', 'invalid'],
  ])('reads %o as %o', (input, expected) => {
    expect(readQuantity(input)).toBe(expected)
  })
})
