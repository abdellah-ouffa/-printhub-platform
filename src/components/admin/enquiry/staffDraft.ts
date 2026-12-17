import {
  STATUSES,
  STORED_KINDS,
  type EnquiryStatus,
  type StoredKind,
} from '@/domains/enquiries/enquiryKinds'

export type Base = {
  revision: number
  kind: StoredKind
  status: EnquiryStatus
  assignedTo: number | null
  internalNotes: string
}
export type Draft = Omit<Base, 'revision'>
export type StoredDraft = { base: Base; draft: Draft }

type FieldError = { path?: string; message?: string }
export type ErrorBody = {
  errors?: { message?: string; data?: { errors?: FieldError[] } }[]
}

const MAX_STORED_NOTES = 100_000

export function draftOf({ kind, status, assignedTo, internalNotes }: Base): Draft {
  return { kind, status, assignedTo, internalNotes }
}

function assignedOf(value: unknown): number | null {
  if (typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    return Number((value as { id: unknown }).id)
  }
  return null
}

export function baseOf(doc: Record<string, unknown>): Base {
  return {
    revision: Number(doc.revision ?? 0),
    kind: doc.kind as StoredKind,
    status: doc.status as EnquiryStatus,
    assignedTo: assignedOf(doc.assignedTo),
    internalNotes: typeof doc.internalNotes === 'string' ? doc.internalNotes : '',
  }
}

export function sameDraft(first: Draft, second: Draft): boolean {
  return (
    first.kind === second.kind &&
    first.status === second.status &&
    first.assignedTo === second.assignedTo &&
    first.internalNotes === second.internalNotes
  )
}

export function fieldErrors(body: ErrorBody): FieldError[] {
  return (body.errors ?? []).flatMap((error) =>
    error.data?.errors?.length ? error.data.errors : [{ message: error.message }],
  )
}

export function afterSave(current: Draft, sent: Draft, saved: Base): Draft {
  return sameDraft(current, sent) ? draftOf(saved) : current
}

export function draftKey(userId: number, enquiryId: number): string {
  return `printhub:enquiry-draft:${userId}:${enquiryId}`
}

function isDraft(value: unknown): value is Draft {
  if (!value || typeof value !== 'object') return false
  const draft = value as Record<string, unknown>
  return (
    STORED_KINDS.some((kind) => kind === draft.kind) &&
    STATUSES.some((status) => status === draft.status) &&
    (draft.assignedTo === null ||
      (typeof draft.assignedTo === 'number' && Number.isSafeInteger(draft.assignedTo))) &&
    typeof draft.internalNotes === 'string' &&
    draft.internalNotes.length <= MAX_STORED_NOTES
  )
}

export function parseStoredDraft(raw: string | null): StoredDraft | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as { base?: unknown; draft?: unknown }
    if (!isDraft(value.draft) || !isDraft(value.base)) return null
    const revision = (value.base as { revision?: unknown }).revision
    if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) return null
    const stored = { base: { ...value.base, revision }, draft: value.draft }
    return sameDraft(stored.draft, draftOf(stored.base)) ? null : stored
  } catch {
    return null
  }
}

export function readStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, value)
  } catch {
    return
  }
}
