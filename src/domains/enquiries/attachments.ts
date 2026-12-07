import { findImageProblem } from '@/domains/media/imageValidation'
import {
  ATTACHMENT_TYPES,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
  type QuoteErrorCode,
} from './quoteSchema'

type AttachmentType = (typeof ATTACHMENT_TYPES)[number]

export type Attachment = { data: Buffer; mimetype: AttachmentType; name: string; size: number }
export type AttachmentResult = { attachments: Attachment[] } | { code: QuoteErrorCode }

const EXTENSIONS: Record<AttachmentType, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

const SIGNATURES: { type: AttachmentType; offset: number; bytes: string }[] = [
  { type: 'application/pdf', offset: 0, bytes: '%PDF-' },
  { type: 'image/jpeg', offset: 0, bytes: '\xff\xd8\xff' },
  { type: 'image/png', offset: 0, bytes: '\x89PNG\r\n\x1a\n' },
  { type: 'image/webp', offset: 8, bytes: 'WEBP' },
]

export function detectAttachmentType(data: Buffer): AttachmentType | null {
  const match = SIGNATURES.find(
    ({ offset, bytes }) =>
      data.subarray(offset, offset + bytes.length).toString('latin1') === bytes,
  )
  return match?.type ?? null
}

async function readAttachment(file: File): Promise<Attachment | QuoteErrorCode> {
  if (file.size > MAX_ATTACHMENT_BYTES) return 'attachment-size'
  const data = Buffer.from(await file.arrayBuffer())
  const mimetype = detectAttachmentType(data)
  if (!mimetype) return 'attachment-type'
  if (mimetype !== 'application/pdf' && (await findImageProblem(data))) return 'attachment-type'
  return {
    data,
    mimetype,
    name: `${crypto.randomUUID()}.${EXTENSIONS[mimetype]}`,
    size: data.length,
  }
}

export async function readAttachments(entries: FormDataEntryValue[]): Promise<AttachmentResult> {
  const files = entries.filter((entry) => entry instanceof File).filter((file) => file.size > 0)
  if (files.length > MAX_ATTACHMENTS) return { code: 'attachment-count' }
  const attachments: Attachment[] = []
  for (const file of files) {
    const result = await readAttachment(file)
    if (typeof result === 'string') return { code: result }
    attachments.push(result)
  }
  return { attachments }
}
