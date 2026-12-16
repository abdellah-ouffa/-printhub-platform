import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ErrorSummary, summaryEntries } from '@/components/enquiries/ErrorSummary'
import { foldedServices } from '@/components/enquiries/ProjectChoice'
import { QuoteSent } from '@/components/enquiries/QuoteSent'
import { messagesFor } from '@/messages'

const text = messagesFor('en').quote

describe('quote error summary', () => {
  it('follows the order of the quote form and links every field error', () => {
    const entries = summaryEntries(
      [
        { field: 'contact', code: 'invalid-contact' },
        { field: 'name', code: 'required' },
        { field: 'quantity', code: 'invalid-quantity' },
        { field: 'form', code: 'server-error' },
      ],
      text.errors,
      'q',
      false,
    )
    expect(entries.map(({ field, anchor }) => [field, anchor])).toEqual([
      ['form', null],
      ['quantity', 'q-quantity'],
      ['name', 'q-name'],
      ['contact', 'q-contact'],
    ])
  })

  it('puts the message after the contact details on the contact form', () => {
    const entries = summaryEntries(
      [
        { field: 'message', code: 'message-required' },
        { field: 'name', code: 'required' },
      ],
      text.errors,
      'c',
      true,
    )
    expect(entries.map(({ field }) => field)).toEqual(['name', 'message'])
  })

  it('renders a focusable group naming its list, with links only for fields', () => {
    const markup = renderToStaticMarkup(
      createElement(ErrorSummary, {
        ref: null,
        title: text.errorSummary,
        entries: [
          { field: 'form', message: text.errors['server-error'], anchor: null },
          { field: 'name', message: text.errors.required, anchor: 'q-name' },
        ],
        onSelect: () => {},
      }),
    )
    expect(markup).toMatch(/role="group" tabindex="-1" aria-labelledby="[^"]+-title"/)
    expect(markup).toContain(`<a href="#q-name">${text.errors.required}</a>`)
    expect(markup).toContain(`<li>${text.errors['server-error']}</li>`)
  })
})

describe('quote confirmation', () => {
  it('gives the reference and the next step without a response-time promise', () => {
    const markup = renderToStaticMarkup(
      createElement(QuoteSent, { text, reference: 'PH-2026-ABCD1234', onAnother: () => {} }),
    )
    expect(markup).toContain('<h3 tabindex="-1">')
    expect(markup).toContain('PH-2026-ABCD1234')
    expect(markup).toContain(text.sentNext)
    for (const locale of ['fr', 'en', 'ar'] as const) {
      expect(messagesFor(locale).quote.sentNext).not.toMatch(/\d/)
    }
  })
})

describe('folded project types', () => {
  const services = [1, 2, 3, 4, 5, 6].map((id) => ({ id, title: `Service ${id}` }))

  it('folds the types after the first three', () => {
    expect(foldedServices(services, null)).toEqual([4, 5, 6])
  })

  it('never folds the selected type', () => {
    expect(foldedServices(services, 5)).toEqual([4, 6])
    expect(foldedServices(services.slice(0, 3), null)).toEqual([])
  })
})
