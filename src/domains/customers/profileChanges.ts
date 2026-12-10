import { Forbidden, type CollectionBeforeOperationHook } from 'payload'
import { hasRole } from '@/domains/identity/access'

export const PROFILE_FIELDS = ['name', 'accountType', 'company', 'phone', 'locale'] as const

const PROFILE = new Set<string>(PROFILE_FIELDS)

export function refusedProfileFields(data: unknown): string[] {
  if (!data || typeof data !== 'object') return []
  return Object.keys(data).filter((field) => !PROFILE.has(field))
}

export const limitProfileChanges: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== 'update' || args.overrideAccess === true || hasRole(req, 'admin')) return args
  if (refusedProfileFields(args.data).length > 0) throw new Forbidden(req.t)
  return args
}
