import type { Access, FieldAccess, PayloadRequest } from 'payload'

export const STAFF_ROLES = ['admin', 'editor', 'sales'] as const
export type StaffRole = (typeof STAFF_ROLES)[number]

type AuthenticatedRequest = Pick<PayloadRequest, 'user'>

export function staffUser({ user }: AuthenticatedRequest) {
  return user?.collection === 'users' ? user : null
}

export function customerUser({ user }: AuthenticatedRequest) {
  return user?.collection === 'customers' ? user : null
}

export function hasRole(request: AuthenticatedRequest, ...roles: StaffRole[]): boolean {
  const role = staffUser(request)?.role
  return role ? roles.includes(role) : false
}

export const adminsOnly: Access = ({ req }) => hasRole(req, 'admin')
export const contentTeam: Access = ({ req }) => hasRole(req, 'admin', 'editor')
export const salesTeam: Access = ({ req }) => hasRole(req, 'admin', 'sales')
export const anyStaff: Access = ({ req }) => hasRole(req, ...STAFF_ROLES)
export const nobody: Access = () => false

export const adminFieldOnly: FieldAccess = ({ req }) => hasRole(req, 'admin')
