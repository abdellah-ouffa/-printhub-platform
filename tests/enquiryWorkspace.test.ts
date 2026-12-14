import {
  ValidationError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeOperationHook,
  type PayloadRequest,
} from 'payload'
import { describe, expect, it } from 'vitest'
import {
  formatDateTime,
  formatSize,
  mailHref,
  paragraphsOf,
  telHref,
  typeName,
} from '@/components/admin/enquiry/format'
import { WORKSPACE_COPY } from '@/components/admin/enquiry/copy'
import { QuoteRequests } from '@/domains/enquiries/QuoteRequests'
import { captureRevision, guardRevision, readRevision } from '@/domains/enquiries/revision'
import { contactTypeOf, historyOf, staffState } from '@/domains/enquiries/workspace'
import type { QuoteRequest } from '@/payload-types'

type ChangeArgs = Parameters<CollectionBeforeChangeHook>[0]
type OperationArgs = Parameters<CollectionBeforeOperationHook>[0]

function request(context: Record<string, unknown> = {}) {
  return { context, payload: { db: { sessions: {} } } } as unknown as PayloadRequest
}

function guard(req: PayloadRequest, operation: 'create' | 'update' = 'update') {
  return guardRevision({
    collection: QuoteRequests,
    context: req.context,
    data: { internalNotes: 'Note' },
    operation,
    originalDoc: operation === 'update' ? { id: 1, revision: 3 } : undefined,
    req,
  } as unknown as ChangeArgs)
}

describe('enquiry revision policy', () => {
  it('reads only whole, non-negative revisions', () => {
    expect(readRevision(0)).toBe(0)
    expect(readRevision(42)).toBe(42)
    expect(readRevision('7')).toBe(7)
    for (const value of [-1, 1.5, '1.5', '', 'abc', null, undefined, {}, Number.NaN]) {
      expect(readRevision(value)).toBeNull()
    }
  })

  it('records the revision the client sent before Payload merges stored values', async () => {
    const req = request()
    await captureRevision({
      args: { data: { revision: 4 } },
      operation: 'update',
      req,
    } as unknown as OperationArgs)
    expect(req.context.expectedEnquiryRevision).toBe(4)
    const missing = request()
    await captureRevision({
      args: { data: { status: 'new' } },
      operation: 'update',
      req: missing,
    } as unknown as OperationArgs)
    expect(missing.context.expectedEnquiryRevision).toBeNull()
  })

  it('refuses a staff update that does not say which revision it changes', async () => {
    await expect(guard(request())).rejects.toBeInstanceOf(ValidationError)
    await expect(guard(request({ expectedEnquiryRevision: 'abc' }))).rejects.toMatchObject({
      data: { errors: [{ path: 'revision' }] },
    })
  })

  it('refuses a revision check outside a database transaction', async () => {
    await expect(guard(request({ expectedEnquiryRevision: 3 }))).rejects.toThrow(
      'quote-request-update-outside-transaction',
    )
  })

  it('leaves new submissions alone', async () => {
    expect(await guard(request(), 'create')).toEqual({ internalNotes: 'Note' })
  })

  it('keeps the revision field hidden and out of bulk editing', () => {
    const field = QuoteRequests.fields.find((entry) => 'name' in entry && entry.name === 'revision')
    expect(field).toMatchObject({
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: { hidden: true, disableBulkEdit: true },
    })
  })
})

describe('enquiry workspace presentation', () => {
  it('recognises the kind of contact without claiming it is verified', () => {
    expect(contactTypeOf('client@example.test')).toBe('email')
    expect(contactTypeOf('+212 6 12 34 56 78')).toBe('phone')
    expect(contactTypeOf('Instagram @atelier')).toBe('other')
    for (const copy of Object.values(WORKSPACE_COPY)) expect(copy.unverified).not.toBe('')
  })

  it('starts with the received event, then orders later events by time', () => {
    const doc = {
      kind: 'quote',
      createdAt: '2026-12-01T09:00:00.000Z',
      classifiedAt: '2026-12-03T09:00:00.000Z',
      classifiedBy: { id: 2 },
      history: [
        { status: 'new', changedAt: '2026-12-01T08:59:59.990Z', changedBy: null },
        { status: 'won', changedAt: '2026-12-04T09:00:00.000Z', changedBy: 3 },
      ],
    } as unknown as QuoteRequest
    expect(historyOf(doc).map((entry) => entry.type)).toEqual([
      'received',
      'status',
      'classified',
      'status',
    ])
    expect(historyOf(doc)[2]).toMatchObject({ kind: 'quote', by: 2 })
  })

  it('exposes only the editable staff values', () => {
    expect(
      staffState({
        kind: 'contact',
        status: 'new',
        assignedTo: { id: 5 } as QuoteRequest['assignedTo'],
        internalNotes: null,
        revision: 2,
      }),
    ).toEqual({ revision: 2, kind: 'contact', status: 'new', assignedTo: 5, internalNotes: '' })
  })

  it('keeps message paragraphs and line breaks exactly as written', () => {
    const text = 'Bonjour,\r\nligne deux\r\n\r\n\r\n<script>alert(1)</script>\n\n  '
    expect(paragraphsOf(text)).toEqual(['Bonjour,\nligne deux', '<script>alert(1)</script>'])
  })

  it('shows dates in Morocco time for each admin language', () => {
    const value = '2026-01-15T23:30:00.000Z'
    expect(formatDateTime(value, 'fr')).toContain('16')
    expect(formatDateTime(value, 'fr')).toMatch(/00:30/)
    expect(formatDateTime(value, 'en')).toMatch(/00:30/)
    expect(formatDateTime(value, 'ar')).not.toBe('')
  })

  it('describes attachments without guessing', () => {
    expect(typeName('application/pdf')).toBe('PDF')
    expect(typeName('application/x-unknown')).toBe('application/x-unknown')
    expect(typeName(null)).toBeNull()
    expect(formatSize(2048, 'en')).toMatch(/2\s?kB/i)
    expect(formatSize(3 * 1024 * 1024, 'en')).toMatch(/3\s?MB/i)
    expect(formatSize(null, 'fr')).toBeNull()
  })

  it('builds contact links that cannot run script', () => {
    expect(telHref('+212 6-12 (34) 56')).toBe('tel:+2126123456')
    expect(mailHref('client@example.test')).toBe('mailto:client@example.test')
    expect(mailHref('javascript:alert(1)@x.test')).toMatch(/^mailto:javascript%3Aalert/)
  })
})
