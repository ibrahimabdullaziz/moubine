import type { Access, FieldAccess, PayloadRequest } from 'payload'

/**
 * Reusable access rules. The default for anything new is "nobody": open it up on purpose.
 * Every collection's REST endpoint is public, so a missing rule is a data leak.
 */

export const ROLES = ['owner', 'staff', 'teacher', 'customer'] as const
export type Role = (typeof ROLES)[number]

type RequestUser = PayloadRequest['user']

export function hasRole(user: RequestUser | undefined, ...roles: Role[]): boolean {
  return Boolean(user && roles.includes(user.role as Role))
}

export const isOwnerUser = (user: RequestUser | undefined) => hasRole(user, 'owner')
export const isStaffUser = (user: RequestUser | undefined) => hasRole(user, 'owner', 'staff')

export const nobody: Access = () => false
export const anyone: Access = () => true
export const isLoggedIn: Access = ({ req }) => Boolean(req.user)
export const isOwner: Access = ({ req }) => isOwnerUser(req.user)
/** Owner or staff. */
export const isStaff: Access = ({ req }) => isStaffUser(req.user)

/** Staff see everything; a logged-in user sees the records whose `field` points at them. */
export const ownRecords =
  (field = 'owner'): Access =>
  ({ req }) => {
    if (isStaffUser(req.user)) return true
    if (req.user) return { [field]: { equals: req.user.id } }
    return false
  }

/** For collections with drafts: the public reads published documents, staff read all. */
export const publicPublished: Access = ({ req }) =>
  isStaffUser(req.user) || { _status: { equals: 'published' } }

export const isOwnerField: FieldAccess = ({ req }) => isOwnerUser(req.user)
export const isStaffField: FieldAccess = ({ req }) => isStaffUser(req.user)
export const isLoggedInField: FieldAccess = ({ req }) => Boolean(req.user)

/** Only the owner and staff get into /admin. Teachers use /prof and customers /compte. */
export const canUseAdmin = ({ req }: { req: PayloadRequest }) => isStaffUser(req.user)
