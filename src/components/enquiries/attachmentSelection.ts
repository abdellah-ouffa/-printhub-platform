import {
  ATTACHMENT_TYPES,
  MAX_ATTACHMENTS,
  MAX_ATTACHMENT_BYTES,
} from '@/domains/enquiries/quoteSchema'

export type FileProblem = 'attachment-type' | 'attachment-size' | 'attachment-count'
export type FileRejection = { name: string; problem: FileProblem }
export type FileSelection = { files: File[]; added: File[]; rejected: FileRejection[] }

const EXTENSION_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}

function declaredType(file: File): string {
  if (file.type) return file.type
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXTENSION_TYPES[extension] ?? ''
}

function isSameFile(first: File, second: File): boolean {
  return (
    first.name === second.name &&
    first.size === second.size &&
    first.lastModified === second.lastModified
  )
}

function problemOf(file: File, kept: number): FileProblem | null {
  const type = declaredType(file)
  if (file.size === 0 || !ATTACHMENT_TYPES.some((accepted) => accepted === type)) {
    return 'attachment-type'
  }
  if (file.size > MAX_ATTACHMENT_BYTES) return 'attachment-size'
  if (kept >= MAX_ATTACHMENTS) return 'attachment-count'
  return null
}

export function addFiles(current: File[], incoming: File[]): FileSelection {
  const files = [...current]
  const added: File[] = []
  const rejected: FileRejection[] = []
  for (const file of incoming) {
    if (files.some((kept) => isSameFile(kept, file))) continue
    const problem = problemOf(file, files.length)
    if (problem) {
      rejected.push({ name: file.name, problem })
      continue
    }
    files.push(file)
    added.push(file)
  }
  return { files, added, rejected }
}

export function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`
}
