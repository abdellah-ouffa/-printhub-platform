'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { Locale } from '@/config/locales'
import { businessToday, formatCalendarDate } from '@/domains/enquiries/preferredDate'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'
import { Calendar } from './Calendar'

type DateFieldProps = {
  locale: Locale
  text: Messages['quote']['date']
  value: string | null
  onChange: (value: string | null) => void
  error: string | null
}

type Opened = { today: string; sheet: boolean }

const SHEET_QUERY = '(max-width: 760px)'

export function DateField({ locale, text, value, onChange, error }: DateFieldProps) {
  const id = useId()
  const [opened, setOpened] = useState<Opened | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const sheet = opened?.sheet ?? false
  const shown = value ? formatCalendarDate(value, locale) : null
  const describedBy = error ? `${id}-note ${id}-error` : `${id}-note`

  const close = (returnFocus: boolean) => {
    setOpened(null)
    if (returnFocus) trigger.current?.focus()
  }

  useEffect(() => {
    if (!opened || opened.sheet) return
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpened(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [opened])

  useEffect(() => {
    if (!sheet) return
    const page = document.documentElement
    const previous = page.style.overflow
    page.style.overflow = 'hidden'
    return () => {
      page.style.overflow = previous
    }
  }, [sheet])

  return (
    <div className="field field--full datefield" ref={root}>
      <label id={`${id}-label`} htmlFor={`${id}-trigger`}>
        {text.label}
      </label>
      <div className="datefield__control">
        <button
          ref={trigger}
          id={`${id}-trigger`}
          type="button"
          role="combobox"
          className="datefield__trigger"
          data-field="preferredDate"
          data-empty={shown ? undefined : true}
          aria-required
          aria-invalid={error ? true : undefined}
          aria-errormessage={error ? `${id}-error` : undefined}
          aria-haspopup="dialog"
          aria-expanded={opened !== null}
          aria-controls={opened ? `${id}-dialog` : undefined}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-describedby={describedBy}
          onClick={() =>
            opened
              ? close(false)
              : setOpened({
                  today: businessToday(),
                  sheet: window.matchMedia(SHEET_QUERY).matches,
                })
          }
        >
          <span id={`${id}-value`}>{shown ?? text.choose}</span>
          <Icon name="calendar" />
        </button>
        {opened && (
          <Calendar
            id={`${id}-dialog`}
            locale={locale}
            text={text}
            today={opened.today}
            sheet={opened.sheet}
            value={value}
            container={root}
            onChoose={(day) => {
              onChange(day)
              close(true)
            }}
            onClear={() => {
              onChange(null)
              close(true)
            }}
            onClose={close}
          />
        )}
      </div>
      <input type="hidden" name="preferredDate" value={value ?? ''} />
      <p className="datefield__note" id={`${id}-note`}>
        {text.note}
      </p>
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}
