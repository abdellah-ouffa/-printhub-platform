import { ValidationError, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'
import { classifyEnquiry, decideClassification } from '@/domains/enquiries/classification'
import { allowsStatus, STORED_KINDS } from '@/domains/enquiries/enquiryKinds'
import { QuoteRequests } from '@/domains/enquiries/QuoteRequests'
import { enquiryFields, enquirySchema, toQuoteErrors } from '@/domains/enquiries/quoteSchema'

type HookArgs = Parameters<CollectionBeforeChangeHook>[0]

const shared = {
  submissionKey: 'f3f0d2a4-7a0b-4a51-9d3a-0a1f2b3c4d5e',
  locale: 'ar',
  name: 'Sara Test',
  contact: 'sara@example.com',
}
const contact = { ...shared, kind: 'contact', message: 'سؤال قصير' }
const quote = { ...shared, kind: 'quote', dimensions: '500 x A5', deadline: 'one-month' }

function errorsOf(input: Record<string, unknown>) {
  const result = enquirySchema.safeParse(input)
  return result.success ? [] : toQuoteErrors(result.error)
}

describe('enquiry validation', () => {
  it('accepts a contact message with only contact fields', () => {
    expect(enquirySchema.parse({ ...contact, service: '4' })).toEqual({
      ...contact,
      service: 4,
    })
  })

  it('accepts a quote request with its specifications', () => {
    expect(enquirySchema.parse({ ...quote, category: '', image: '9' })).toMatchObject({
      kind: 'quote',
      category: null,
      image: 9,
      dimensions: '500 x A5',
      deadline: 'one-month',
      message: '',
    })
  })

  it.each([
    ['category', '3'],
    ['image', '12'],
    ['dimensions', '500 x A5'],
    ['deadline', 'two-weeks'],
    ['deadline', ''],
  ])('refuses a contact message carrying the quote field %s', (field, value) => {
    expect(errorsOf({ ...contact, [field]: value })).toEqual([
      { field: 'form', code: 'invalid-form' },
    ])
  })

  it('drops fields that no visitor form may set', () => {
    const forged = {
      customer: '1',
      status: 'won',
      reference: 'PH-0000-FORGED00',
      classifiedBy: '1',
      internalNotes: 'injecté',
    }
    for (const input of [contact, quote]) {
      const parsed = enquirySchema.parse({ ...input, ...forged })
      for (const field of Object.keys(forged)) expect(parsed).not.toHaveProperty(field)
    }
  })

  it.each([undefined, '', 'unclassified', 'QUOTE', 'newsletter'])(
    'refuses a missing or unknown kind (%s)',
    (kind) => {
      expect(errorsOf({ ...shared, message: 'Bonjour', kind })).toEqual([
        { field: 'form', code: 'invalid-form' },
      ])
    },
  )

  it('requires a message only for contact messages', () => {
    expect(errorsOf({ ...contact, message: '   ' })).toEqual([
      { field: 'message', code: 'message-required' },
    ])
    expect(errorsOf({ ...quote, message: '' })).toEqual([])
  })

  it('reports an overlong message as an invalid form', () => {
    expect(errorsOf({ ...contact, message: 'x'.repeat(4001) })).toEqual([
      { field: 'form', code: 'invalid-form' },
    ])
  })

  it('ignores only the trap and attachment controls when reading the form', () => {
    const form = new FormData()
    form.set('kind', 'contact')
    form.set('website', '')
    form.append('attachments', new File(['%PDF-'], 'plan.pdf'))
    form.set('dimensions', '10 x 10')
    expect(enquiryFields(form)).toEqual({ kind: 'contact', dimensions: '10 x 10' })
  })
})

const sales = { id: 2, collection: 'users', role: 'sales' }

function classify(data: Record<string, unknown>, originalDoc?: Record<string, unknown>) {
  const req = { user: sales } as unknown as PayloadRequest
  return decideClassification({
    data,
    operation: originalDoc ? 'update' : 'create',
    originalDoc,
    req,
  })
}

describe('enquiry classification', () => {
  it('refuses to update a request outside a database transaction', async () => {
    const req = { user: sales, payload: { db: { sessions: {} } } } as unknown as PayloadRequest
    const update = classifyEnquiry({
      collection: QuoteRequests,
      context: {},
      data: { kind: 'contact' },
      operation: 'update',
      originalDoc: { id: 1, kind: 'unclassified', status: 'new' },
      req,
    } as unknown as HookArgs)
    await expect(update).rejects.toThrow('quote-request-update-outside-transaction')
  })

  it('lets staff classify a request once, recording who did it', () => {
    const result = classify({ kind: 'contact' }, { kind: 'unclassified', status: 'new' })
    expect(result).toMatchObject({ kind: 'contact', classifiedBy: 2 })
    expect(Date.parse(String(result.classifiedAt))).not.toBeNaN()
  })

  it.each([
    [{ kind: 'quote' }, { kind: 'contact', status: 'new' }],
    [{ kind: 'contact' }, { kind: 'quote', status: 'new' }],
    [{ kind: 'unclassified' }, { kind: 'quote', status: 'new' }],
    [{ kind: 'spam' }, { kind: 'unclassified', status: 'new' }],
  ])('refuses changing %o on %o', (data, original) => {
    expect(() => classify(data, original)).toThrow(ValidationError)
  })

  it('keeps unrelated updates unchanged', () => {
    const data = { status: 'in-progress', internalNotes: 'Rappeler' }
    expect(classify(data, { kind: 'contact', status: 'new' })).toBe(data)
    expect(classify({ kind: 'quote' }, { kind: 'quote', status: 'new' })).toEqual({
      kind: 'quote',
    })
  })

  it('keeps quote-only statuses away from contact messages', () => {
    expect(() => classify({ status: 'quoted' }, { kind: 'contact', status: 'new' })).toThrow(
      ValidationError,
    )
    expect(() => classify({ kind: 'contact' }, { kind: 'unclassified', status: 'won' })).toThrow(
      ValidationError,
    )
    expect(classify({ status: 'won' }, { kind: 'unclassified', status: 'new' })).toEqual({
      status: 'won',
    })
    expect(allowsStatus('quote', 'won')).toBe(true)
    expect(allowsStatus('contact', 'closed')).toBe(true)
  })

  it('stores the three kinds with readable labels in every admin language', () => {
    const field = QuoteRequests.fields.find((entry) => 'name' in entry && entry.name === 'kind')
    expect(field).toMatchObject({ type: 'select', required: true, index: true })
    const options = field && 'options' in field ? field.options : []
    expect(options.map((option) => (typeof option === 'string' ? option : option.value))).toEqual([
      ...STORED_KINDS,
    ])
    for (const option of options) {
      expect(option).toMatchObject({
        label: { fr: expect.any(String), ar: expect.any(String), en: expect.any(String) },
      })
    }
  })
})
