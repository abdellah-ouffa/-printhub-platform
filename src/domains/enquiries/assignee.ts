import type { Validate } from 'payload'

export const ASSIGNABLE_ROLES = ['admin', 'sales'] as const
export const ASSIGNEE_REFUSED =
  'Choisissez un membre de l’équipe commerciale ou un administrateur pour suivre cette demande.'

export function assigneeIdOf(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0 ? value : undefined
  if (typeof value === 'string') return /^[1-9]\d{0,14}$/.test(value) ? Number(value) : undefined
  if (typeof value === 'object' && 'id' in value) return assigneeIdOf((value as { id: unknown }).id)
  return undefined
}

export function isAssignableRole(role: unknown): boolean {
  return ASSIGNABLE_ROLES.some((allowed) => allowed === role)
}

export const validateAssignee: Validate = async (value, { previousValue, req }) => {
  const id = assigneeIdOf(value)
  if (id === null) return true
  if (id === undefined) return ASSIGNEE_REFUSED
  if (id === assigneeIdOf(previousValue)) return true
  const member = await req.payload.findByID({
    collection: 'users',
    id,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    select: { role: true },
    req,
  })
  return member && isAssignableRole(member.role) ? true : ASSIGNEE_REFUSED
}
