import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { detectAttachmentType, readAttachments } from '@/domains/enquiries/attachments'
import { quoteSchema, toQuoteErrors } from '@/domains/enquiries/quoteSchema'
import { createRateLimiter } from '@/domains/enquiries/rateLimit'
import { createReference } from '@/domains/enquiries/reference'

const validQuote = {
  submissionKey: 'f3f0d2a4-7a0b-4a51-9d3a-0a1f2b3c4d5e',
  locale: 'fr',
  name: 'Sara Test',
  contact: '+212 6 00 00 00 00',
}

describe('quote validation', () => {
  it('normalises optional selections', () => {
    const quote = quoteSchema.parse({ ...validQuote, category: '', image: '12' })
    expect(quote).toMatchObject({ category: null, image: 12, deadline: 'flexible', message: '' })
  })

  it('reports readable field errors', () => {
    const result = quoteSchema.safeParse({ ...validQuote, name: '', contact: 'nope' })
    expect(result.error && toQuoteErrors(result.error)).toEqual([
      { field: 'name', code: 'required' },
      { field: 'contact', code: 'invalid-contact' },
    ])
  })
})

describe('attachments', () => {
  it('detects content instead of trusting the declared type', async () => {
    const script = new File(['<script>alert(1)</script>'], 'logo.png', { type: 'image/png' })
    expect(await readAttachments([script])).toEqual({ code: 'attachment-type' })
    expect(detectAttachmentType(Buffer.from('%PDF-1.7'))).toBe('application/pdf')
  })

  it('stores accepted files under a generated name', async () => {
    const image = await sharp({
      create: { width: 8, height: 8, channels: 3, background: '#d6198f' },
    })
      .png()
      .toBuffer()
    const result = await readAttachments([new File([new Uint8Array(image)], '../../logo.png')])
    expect(result).toMatchObject({
      attachments: [{ mimetype: 'image/png', name: expect.stringMatching(/^[0-9a-f-]{36}\.png$/) }],
    })
  })

  it('limits the number of files', async () => {
    const files = Array.from({ length: 6 }, () => new File(['%PDF-'], 'plan.pdf'))
    expect(await readAttachments(files)).toEqual({ code: 'attachment-count' })
  })
})

describe('abuse protection', () => {
  it('blocks a visitor above the limit and resets later', () => {
    const isAllowed = createRateLimiter({ maximum: 2, windowMs: 1000 })
    expect([0, 1, 2].map((time) => isAllowed('visitor', time))).toEqual([true, true, false])
    expect(isAllowed('visitor', 1000)).toBe(true)
  })

  it('creates references without ambiguous characters', () => {
    expect(createReference(new Date('2026-12-02'))).toMatch(/^PH-2026-[2-9A-HJ-NP-Z]{8}$/)
  })
})
