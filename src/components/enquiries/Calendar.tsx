'use client'

import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import { directionOf, type Locale } from '@/config/locales'
import {
  clampDate,
  dayNumber,
  keyTarget,
  LAST_CALENDAR_DATE,
  monthGrid,
  monthOf,
  monthTitle,
  shiftMonths,
  weekdayNames,
} from '@/domains/enquiries/calendar'
import { formatCalendarDate } from '@/domains/enquiries/preferredDate'
import type { Messages } from '@/messages'
import { Icon } from '../Icon'

type CalendarProps = {
  id: string
  locale: Locale
  text: Messages['quote']['date']
  today: string
  sheet: boolean
  value: string | null
  container: RefObject<HTMLDivElement | null>
  onChoose: (day: string) => void
  onClear: () => void
  onClose: (returnFocus: boolean) => void
}

const FOCUSABLE = 'button:not([disabled]):not([tabindex="-1"])'

function trapFocus(event: KeyboardEvent<HTMLDivElement>): void {
  const items = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)]
  const first = items[0]
  const last = items[items.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

export function Calendar({
  id,
  locale,
  text,
  today,
  sheet,
  value,
  container,
  onChoose,
  onClear,
  onClose,
}: CalendarProps) {
  const [active, setActive] = useState(() => (value && value >= today ? value : today))
  const moveFocus = useRef(true)
  const dialog = useRef<HTMLDivElement>(null)
  const rtl = directionOf(locale) === 'rtl'
  const month = monthOf(active)

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    dialog.current?.querySelector<HTMLButtonElement>(`[data-date="${active}"]`)?.focus()
  }, [active])

  const showMonth = (day: string, keepFocusInGrid: boolean) => {
    moveFocus.current = keepFocusInGrid
    setActive(clampDate(day, today))
  }

  const onGridKey = (event: KeyboardEvent<HTMLTableElement>) => {
    const target = keyTarget(active, { key: event.key, shiftKey: event.shiftKey, rtl })
    if (!target) return
    event.preventDefault()
    showMonth(target, true)
  }

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose(true)
    } else if (event.key === 'Tab' && sheet) {
      trapFocus(event)
    }
  }

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (!sheet && next instanceof Node && !container.current?.contains(next)) onClose(false)
  }

  const previous = clampDate(shiftMonths(active, -1), today)
  const next = shiftMonths(active, 1)
  const label = (day: string) => {
    const full = formatCalendarDate(day, locale) ?? day
    return day === today ? `${full}, ${text.today}` : full
  }

  return (
    <>
      {sheet && <div className="datefield__backdrop" onClick={() => onClose(true)} />}
      <div
        ref={dialog}
        id={id}
        className="calendar"
        data-sheet={sheet ? true : undefined}
        role="dialog"
        aria-modal={sheet ? true : undefined}
        aria-label={text.dialog}
        aria-describedby={`${id}-help`}
        onKeyDown={onKey}
        onBlur={onBlur}
      >
        <div className="calendar__head">
          <button
            type="button"
            className="calendar__step"
            aria-label={text.previous}
            disabled={month <= monthOf(today)}
            onClick={() => showMonth(previous, monthOf(previous) <= monthOf(today))}
          >
            <Icon name={rtl ? 'next' : 'previous'} />
          </button>
          <h4 id={`${id}-month`} aria-live="polite">
            {monthTitle(active, locale)}
          </h4>
          <button
            type="button"
            className="calendar__step"
            aria-label={text.next}
            disabled={month >= monthOf(LAST_CALENDAR_DATE)}
            onClick={() => showMonth(next, monthOf(next) >= monthOf(LAST_CALENDAR_DATE))}
          >
            <Icon name={rtl ? 'previous' : 'next'} />
          </button>
        </div>
        <table
          className="calendar__grid"
          role="grid"
          aria-labelledby={`${id}-month`}
          onKeyDown={onGridKey}
        >
          <thead>
            <tr>
              {weekdayNames(locale).map((weekday) => (
                <th key={weekday.long} scope="col" abbr={weekday.long}>
                  {weekday.short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthGrid(active).map((week, row) => (
              <tr key={`${month}-${row}`}>
                {week.map((day, column) =>
                  day ? (
                    <td key={day} aria-selected={day === value}>
                      <button
                        type="button"
                        data-date={day}
                        tabIndex={day === active ? 0 : -1}
                        disabled={day < today}
                        aria-current={day === today ? 'date' : undefined}
                        aria-label={label(day)}
                        onClick={() => onChoose(day)}
                      >
                        {dayNumber(day, locale)}
                      </button>
                    </td>
                  ) : (
                    <td key={`blank-${row}-${column}`} />
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="visually-hidden" id={`${id}-help`}>
          {text.help}
        </p>
        <div className="calendar__foot">
          {value && (
            <button type="button" className="calendar__action" onClick={onClear}>
              {text.clear}
            </button>
          )}
          <button type="button" className="calendar__action" onClick={() => onClose(true)}>
            {text.close}
          </button>
        </div>
      </div>
    </>
  )
}
