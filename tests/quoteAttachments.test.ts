import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AttachmentField } from '@/components/enquiries/AttachmentField'
import { addFiles } from '@/components/enquiries/attachmentSelection'
import { submissionContent } from '@/components/enquiries/submissionContent'
import { withAttachments } from '@/components/enquiries/useQuoteSubmission'
import { readableSize } from '@/domains/enquiries/fileSize'
import { MAX_ATTACHMENTS, MAX_ATTACHMENT_BYTES } from '@/domains/enquiries/quoteSchema'
import { messagesFor } from '@/messages'

const file = (name: string, size: number, type: string, lastModified = 1) =>
  new File([new Uint8Array(size)], name, { type, lastModified })

describe('quote attachment selection', () => {
  it('keeps accepted files and refuses wrong types, empty files and oversized files', () => {
    const plan = file('plan.pdf', 2048, 'application/pdf')
    const selection = addFiles(
      [],
      [
        plan,
        file('notes.txt', 10, 'text/plain'),
        file('vide.png', 0, 'image/png'),
        file('enorme.jpg', MAX_ATTACHMENT_BYTES + 1, 'image/jpeg'),
      ],
    )
    expect(selection.files).toEqual([plan])
    expect(selection.added).toEqual([plan])
    expect(selection.rejected).toEqual([
      { name: 'notes.txt', problem: 'attachment-type' },
      { name: 'vide.png', problem: 'attachment-type' },
      { name: 'enorme.jpg', problem: 'attachment-size' },
    ])
  })

  it('accepts a file at exactly the size limit and reads the extension when the type is missing', () => {
    const limit = file('limite.webp', MAX_ATTACHMENT_BYTES, 'image/webp')
    const untyped = file('photo.JPEG', 10, '')
    expect(addFiles([], [limit, untyped]).files).toEqual([limit, untyped])
  })

  it('stops at the shared maximum and ignores a file chosen twice', () => {
    const kept = Array.from({ length: MAX_ATTACHMENTS }, (_, index) =>
      file(`page-${index}.png`, 10, 'image/png'),
    )
    const again = addFiles(kept, [kept[0]!, file('extra.png', 10, 'image/png')])
    expect(again.files).toEqual(kept)
    expect(again.added).toEqual([])
    expect(again.rejected).toEqual([{ name: 'extra.png', problem: 'attachment-count' }])
  })

  it('sends only the files still selected, replacing what the file input holds', () => {
    const data = new FormData()
    data.append('name', 'Client')
    data.append('attachments', file('retire.pdf', 10, 'application/pdf'))
    const first = file('a.pdf', 10, 'application/pdf')
    const second = file('b.png', 20, 'image/png')
    const sent = withAttachments(data, [first, second])
    expect(sent.getAll('attachments').map((entry) => (entry as File).name)).toEqual([
      'a.pdf',
      'b.png',
    ])
    expect(sent.get('name')).toBe('Client')
    expect(submissionContent(withAttachments(sent, [first, second]))).toBe(submissionContent(sent))
  })

  it('formats sizes in each language', () => {
    expect(readableSize(MAX_ATTACHMENT_BYTES, 'en')).toMatch(/^10\s?MB$/)
    expect(readableSize(MAX_ATTACHMENT_BYTES, 'fr')).toMatch(/^10\s?Mo$/)
    expect(readableSize(2048, 'ar')).toMatch(/^2\s/)
  })
})

describe('quote attachment field', () => {
  const text = messagesFor('fr').quote
  const render = (files: File[], error: string | null = null) =>
    renderToStaticMarkup(
      createElement(AttachmentField, {
        id: 'q-attachments',
        locale: 'fr',
        text,
        files,
        onChange: () => {},
        error,
      }),
    )

  it('states the shared limits and lists each file with its size and a named remove button', () => {
    const markup = render([file('plan client.pdf', 2048, 'application/pdf')])
    expect(markup).toContain(
      `${MAX_ATTACHMENTS} fichiers, ${readableSize(MAX_ATTACHMENT_BYTES, 'fr')}`,
    )
    expect(markup).toContain('plan client.pdf')
    expect(markup).toContain(readableSize(2048, 'fr'))
    expect(markup).toContain('aria-label="Retirer plan client.pdf"')
    expect(markup).toContain('aria-label="Fichiers sélectionnés : 1 sur 5"')
    expect(markup).not.toContain('aria-invalid')
  })

  it('links the server refusal to the file input', () => {
    const markup = render([], text.errors['attachment-size'])
    expect(markup).toContain('aria-invalid="true"')
    expect(markup).toContain('aria-describedby="q-attachments-hint q-attachments-error"')
    expect(markup).toContain(text.errors['attachment-size'])
    expect(markup).not.toContain('<ul')
  })
})
