import { ValidationError, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'
import { staffUser } from '@/domains/identity/access'
import { allowsStatus, isSubmittedKind, UNCLASSIFIED } from './enquiryKinds'
import { lockEnquiry } from './rowLock'

type Stored = { kind?: unknown; status?: unknown }
type Decision = {
  data: Record<string, unknown>
  operation: 'create' | 'update'
  originalDoc?: Stored
  req: PayloadRequest
}

function refuse(path: 'kind' | 'status', message: string): never {
  throw new ValidationError({ collection: 'quote-requests', errors: [{ path, message }] })
}

export function decideClassification({ data, operation, originalDoc, req }: Decision) {
  const previous = originalDoc?.kind
  const kind = data.kind ?? previous
  const changed = operation === 'update' && kind !== previous
  if (changed && (previous !== UNCLASSIFIED || !isSubmittedKind(kind))) {
    refuse('kind', 'Seule une demande à classer peut recevoir un type.')
  }
  if (!allowsStatus(kind, data.status ?? originalDoc?.status)) {
    refuse('status', 'Ce statut est réservé aux demandes de devis.')
  }
  if (!changed) return data
  return {
    ...data,
    kind,
    classifiedBy: staffUser(req)?.id ?? null,
    classifiedAt: new Date().toISOString(),
  }
}

export const classifyEnquiry: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation === 'update' && originalDoc) {
    const current = await lockEnquiry(req, originalDoc.id)
    if (current?.kind !== originalDoc.kind || current?.status !== originalDoc.status) {
      refuse('kind', 'Cette demande vient d’être modifiée. Rechargez-la puis recommencez.')
    }
  }
  return decideClassification({ data, operation, originalDoc, req })
}
