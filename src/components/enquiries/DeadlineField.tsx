'use client'

import { useId } from 'react'
import type { Locale } from '@/config/locales'
import { DEADLINES } from '@/domains/enquiries/quoteSchema'
import type { Messages } from '@/messages'
import { DateField } from './DateField'

type Deadline = (typeof DEADLINES)[number]

type DeadlineFieldProps = {
  locale: Locale
  text: Messages['quote']
  deadline: Deadline
  onDeadline: (deadline: Deadline) => void
  date: string | null
  onDate: (date: string | null) => void
  dateError: string | null
  anchor?: string
}

export function DeadlineField({
  locale,
  text,
  deadline,
  onDeadline,
  date,
  onDate,
  dateError,
  anchor,
}: DeadlineFieldProps) {
  const id = useId()
  return (
    <>
      <fieldset className="field field--full" id={anchor}>
        <legend>{text.deadline}</legend>
        <div className="chips">
          {DEADLINES.map((option) => (
            <div className="chip" key={option}>
              <input
                type="radio"
                name="deadline"
                id={`${id}-${option}`}
                value={option}
                checked={deadline === option}
                onChange={() => onDeadline(option)}
              />
              <label htmlFor={`${id}-${option}`}>{text.deadlines[option]}</label>
            </div>
          ))}
        </div>
      </fieldset>
      {deadline === 'specific' && (
        <DateField
          locale={locale}
          text={text.date}
          value={date}
          onChange={onDate}
          error={dateError}
        />
      )}
    </>
  )
}
