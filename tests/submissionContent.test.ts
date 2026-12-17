import { describe, expect, it } from 'vitest'
import { submissionContent } from '@/components/enquiries/submissionContent'

function form(message: string, files: File[]): FormData {
  const data = new FormData()
  data.set('name', 'Client')
  data.set('message', message)
  for (const file of files) data.append('attachments', file)
  return data
}

const emptyPicker = (lastModified: number) =>
  new File([], '', { type: 'application/octet-stream', lastModified })

describe('submission content', () => {
  it('stays the same for an unchanged form with an empty file picker', () => {
    expect(submissionContent(form('Bonjour', [emptyPicker(1)]))).toBe(
      submissionContent(form('Bonjour', [emptyPicker(2)])),
    )
  })

  it('changes when a text field changes', () => {
    expect(submissionContent(form('Bonjour', []))).not.toBe(submissionContent(form('Bonsoir', [])))
  })

  it('changes when a chosen file changes', () => {
    const plan = new File(['a'], 'plan.pdf', { type: 'application/pdf', lastModified: 1 })
    const other = new File(['ab'], 'plan.pdf', { type: 'application/pdf', lastModified: 1 })
    expect(submissionContent(form('Bonjour', [plan]))).not.toBe(
      submissionContent(form('Bonjour', [other])),
    )
    expect(submissionContent(form('Bonjour', [plan]))).not.toBe(
      submissionContent(form('Bonjour', [])),
    )
  })
})
