import type { CollectionBeforeChangeHook } from 'payload'
import { staffUser } from '@/domains/identity/access'

export const recordStatusChange: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const status = data.status ?? originalDoc?.status
  if (!status || status === originalDoc?.status) return data
  const entry = {
    status,
    changedAt: new Date().toISOString(),
    changedBy: staffUser(req)?.id ?? null,
  }
  return { ...data, history: [...(originalDoc?.history ?? []), entry] }
}
