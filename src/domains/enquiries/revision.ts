import {
  ValidationError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeOperationHook,
} from 'payload'
import { lockEnquiry } from './rowLock'

export const REVISION_REQUIRED = 'Rechargez la demande avant de l’enregistrer.'
export const REVISION_CONFLICT =
  'Un autre membre de l’équipe a modifié cette demande. Rechargez-la puis recommencez.'

const EXPECTED = 'expectedEnquiryRevision'

function refuse(message: string): never {
  throw new ValidationError({
    collection: 'quote-requests',
    errors: [{ path: 'revision', message }],
  })
}

export function readRevision(value: unknown): number | null {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) return value
  if (typeof value === 'string' && /^\d{1,15}$/.test(value)) return Number(value)
  return null
}

export const captureRevision: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === 'update') {
    const data = args.data as { revision?: unknown } | undefined
    req.context[EXPECTED] = data?.revision ?? null
  }
  return args
}

export const guardRevision: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation !== 'update' || !originalDoc) return data
  const expected = readRevision(req.context[EXPECTED])
  if (expected === null) refuse(REVISION_REQUIRED)
  const current = readRevision((await lockEnquiry(req, originalDoc.id))?.revision)
  if (current === null || current !== expected || readRevision(originalDoc.revision) !== current) {
    refuse(REVISION_CONFLICT)
  }
  return { ...data, revision: current + 1 }
}
