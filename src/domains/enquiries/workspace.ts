import type { Payload, TypedUser } from 'payload'
import { ASSIGNABLE_ROLES, isAssignableRole } from './assignee'
import { isLocale, type Locale } from '@/config/locales'
import { hasRole } from '@/domains/identity/access'
import type { EnquiryArtwork, QuoteRequest } from '@/payload-types'
import type { EnquiryStatus, StoredKind } from './enquiryKinds'
import { isCalendarDate } from './preferredDate'
import { readRevision } from './revision'

export type ContactType = 'email' | 'phone' | 'other'
export type StaffMember = { id: number; name: string; assignable: boolean }
export type WorkspaceAttachment = {
  id: number
  filename: string
  mimeType: string | null
  filesize: number | null
  url: string
}
export type HistoryEntry =
  | { type: 'received'; at: string }
  | { type: 'classified'; at: string; kind: StoredKind; by: number | null }
  | { type: 'status'; at: string; status: string; by: number | null }

export type StaffState = {
  revision: number
  kind: StoredKind
  status: EnquiryStatus
  assignedTo: number | null
  internalNotes: string
}

export type WorkspaceView = StaffState & {
  id: number
  reference: string
  createdAt: string
  name: string
  contact: string
  contactType: ContactType
  locale: Locale | null
  account: {
    name: string
    email: string
    accountType: 'person' | 'company'
    company: string | null
    phone: string | null
  } | null
  details: {
    service: string | null
    category: string | null
    image: { url: string; alt: string } | null
    dimensions: string | null
    quantity: number | null
    deadline: NonNullable<QuoteRequest['deadline']> | null
    preferredDate: string | null
  }
  message: string
  attachments: WorkspaceAttachment[] | null
  history: HistoryEntry[]
  staff: StaffMember[]
}

const MAX_ATTACHMENTS_LISTED = 20
const MAX_STAFF_LISTED = 200

export function contactTypeOf(contact: string): ContactType {
  if (/^[^\s@]+@[^\s@]+$/.test(contact.trim())) return 'email'
  if (/^\+?[\d\s().-]{6,}$/.test(contact.trim())) return 'phone'
  return 'other'
}

const idOf = (value: unknown): number | null =>
  typeof value === 'number'
    ? value
    : value && typeof value === 'object' && 'id' in value
      ? Number((value as { id: unknown }).id)
      : null

const titleOf = (value: unknown): string | null =>
  value && typeof value === 'object' && 'title' in value
    ? String((value as { title: unknown }).title ?? '') || null
    : null

export function staffState(
  doc: Pick<QuoteRequest, 'kind' | 'status' | 'assignedTo' | 'internalNotes'> & {
    revision?: unknown
  },
): StaffState {
  return {
    revision: readRevision(doc.revision) ?? 0,
    kind: doc.kind,
    status: doc.status,
    assignedTo: idOf(doc.assignedTo),
    internalNotes: doc.internalNotes ?? '',
  }
}

export function historyOf(doc: QuoteRequest): HistoryEntry[] {
  const entries: HistoryEntry[] = []
  if (doc.classifiedAt) {
    entries.push({
      type: 'classified',
      at: doc.classifiedAt,
      kind: doc.kind,
      by: idOf(doc.classifiedBy),
    })
  }
  for (const change of doc.history ?? []) {
    entries.push({
      type: 'status',
      at: change.changedAt,
      status: change.status,
      by: idOf(change.changedBy),
    })
  }
  const received: HistoryEntry = { type: 'received', at: doc.createdAt }
  return [
    received,
    ...entries.sort((first, second) => Date.parse(first.at) - Date.parse(second.at)),
  ]
}

async function loadAttachments(
  payload: Payload,
  user: TypedUser,
  id: number,
): Promise<WorkspaceAttachment[] | null> {
  try {
    const { docs } = await payload.find({
      collection: 'enquiry-artwork',
      where: { quote: { equals: id } },
      overrideAccess: false,
      user,
      depth: 0,
      limit: MAX_ATTACHMENTS_LISTED,
      sort: 'createdAt',
    })
    return docs.flatMap((file: EnquiryArtwork) =>
      file.filename && file.url
        ? [
            {
              id: file.id,
              filename: file.filename,
              mimeType: file.mimeType ?? null,
              filesize: file.filesize ?? null,
              url: file.url,
            },
          ]
        : [],
    )
  } catch {
    return null
  }
}

async function loadStaff(payload: Payload, referenced: number[]): Promise<StaffMember[]> {
  const { docs } = await payload.find({
    collection: 'users',
    where: {
      or: [
        { role: { in: [...ASSIGNABLE_ROLES] } },
        { id: { in: referenced.length ? referenced : [0] } },
      ],
    },
    select: { name: true, role: true },
    overrideAccess: true,
    depth: 0,
    limit: MAX_STAFF_LISTED,
    sort: 'name',
  })
  return docs.map((member) => ({
    id: member.id,
    name: member.name,
    assignable: isAssignableRole(member.role),
  }))
}

function accountOf(doc: QuoteRequest): WorkspaceView['account'] {
  const customer = doc.customer && typeof doc.customer === 'object' ? doc.customer : null
  if (!customer) return null
  return {
    name: customer.name,
    email: customer.email,
    accountType: customer.accountType,
    company: customer.company || null,
    phone: customer.phone || null,
  }
}

function detailsOf(doc: QuoteRequest): WorkspaceView['details'] {
  const service = titleOf(doc.service)
  if (doc.kind === 'contact') {
    return {
      service,
      category: null,
      image: null,
      dimensions: null,
      quantity: null,
      deadline: null,
      preferredDate: null,
    }
  }
  const image = doc.image && typeof doc.image === 'object' ? doc.image : null
  const defaultDeadline = doc.kind === 'unclassified' && doc.deadline === 'flexible'
  return {
    service,
    category: titleOf(doc.category),
    image: image?.url ? { url: image.url, alt: image.alt ?? '' } : null,
    dimensions: doc.dimensions?.trim() || null,
    quantity: Number.isSafeInteger(doc.quantity) ? Number(doc.quantity) : null,
    deadline: defaultDeadline ? null : (doc.deadline ?? null),
    preferredDate:
      doc.deadline === 'specific' && isCalendarDate(doc.preferredDate) ? doc.preferredDate : null,
  }
}

export async function loadWorkspace(
  payload: Payload,
  user: TypedUser | null | undefined,
  id: number,
  contentLocale: Locale,
): Promise<WorkspaceView | null> {
  if (!user || !hasRole({ user }, 'admin', 'sales')) return null
  let doc: QuoteRequest
  try {
    doc = await payload.findByID({
      collection: 'quote-requests',
      id,
      overrideAccess: false,
      user,
      depth: 1,
      locale: contentLocale,
    })
  } catch {
    return null
  }
  const history = historyOf(doc)
  const referenced = [
    idOf(doc.assignedTo),
    ...history.map((entry) => ('by' in entry ? entry.by : null)),
  ].filter((value): value is number => value !== null)
  const [attachments, staff] = await Promise.all([
    loadAttachments(payload, user, doc.id),
    loadStaff(payload, referenced),
  ])
  return {
    ...staffState(doc),
    id: doc.id,
    reference: doc.reference,
    createdAt: doc.createdAt,
    name: doc.name,
    contact: doc.contact,
    contactType: contactTypeOf(doc.contact),
    locale: doc.locale && isLocale(doc.locale) ? doc.locale : null,
    account: accountOf(doc),
    details: detailsOf(doc),
    message: doc.message ?? '',
    attachments,
    history,
    staff,
  }
}
