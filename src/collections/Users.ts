import {
  APIError,
  type Access,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type PayloadRequest,
} from 'payload'

import {
  anyone,
  canUseAdmin,
  isOwner,
  isOwnerField,
  isOwnerUser,
  isStaff,
  isStaffField,
  isStaffUser,
  ROLES,
  type Role,
} from '@/access'
import { writeAudit } from '@/audit/writeAudit'
import { normalizePhone } from '@/domain/people/contact'
import { validatePhone, validateTimeZone } from '@/fields/validators'
import { t, tIn } from '@/i18n/admin'
import { DEFAULT_LOCALE, LOCALES } from '@/i18n/locales'

const DAY_IN_SECONDS = 60 * 60 * 24

/** Staff can manage teachers and customers, never the owner or other staff. */
const STAFF_MANAGES: Role[] = ['teacher', 'customer']

const readUsers: Access = ({ req }) => {
  if (isStaffUser(req.user)) return true
  if (req.user) return { id: { equals: req.user.id } }
  return false
}

const updateUsers: Access = ({ req }) => {
  if (isOwnerUser(req.user)) return true
  if (!req.user) return false
  const self = { id: { equals: req.user.id } }
  if (isStaffUser(req.user)) return { or: [self, { role: { in: STAFF_MANAGES } }] }
  return self
}

async function countOwners(req: PayloadRequest): Promise<number> {
  const { totalDocs } = await req.payload.count({
    collection: 'users',
    where: { role: { equals: 'owner' } },
    overrideAccess: true,
    req,
  })
  return totalDocs
}

const lastOwnerError = (req: PayloadRequest) =>
  new APIError(tIn(req.i18n?.language, 'errors.lastOwner'), 400, undefined, true)

/**
 * The first account ever created owns the site: it is the one made on /admin/create-first-user.
 * Every later public sign-up stays a customer, because only the owner can write `role`.
 */
const firstUserIsOwner: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
  if (totalDocs === 0) data.role = 'owner'
  return data
}

const keepAnOwner: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== 'update' || originalDoc?.role !== 'owner') return data
  if (data.role && data.role !== 'owner' && (await countOwners(req)) <= 1) {
    throw lastOwnerError(req)
  }
  return data
}

const keepAnOwnerOnDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const doc = await req.payload.findByID({ collection: 'users', id, overrideAccess: true, req })
  if (doc.role === 'owner' && (await countOwners(req)) <= 1) throw lastOwnerError(req)
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: t('users.singular'), plural: t('users.plural') },
  admin: {
    group: t('groups.people'),
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'status'],
  },
  auth: {
    verify: true,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 7 * DAY_IN_SECONDS,
    cookies: { sameSite: 'Lax' },
  },
  access: {
    admin: canUseAdmin,
    // Public sign-up. The role field below makes every such account a customer.
    create: anyone,
    read: readUsers,
    update: updateUsers,
    delete: isOwner,
    unlock: isStaff,
  },
  hooks: {
    beforeChange: [firstUserIsOwner, keepAnOwner],
    beforeDelete: [keepAnOwnerOnDelete],
    afterChange: [
      async ({ doc, operation, previousDoc, req }) => {
        const before = operation === 'create' ? null : previousDoc?.role
        const roleWasSet = operation === 'create' ? doc.role !== 'customer' : before !== doc.role
        if (roleWasSet) {
          await writeAudit(req, {
            action: 'user.role_changed',
            entity: 'users',
            entityId: String(doc.id),
            changes: { role: { from: before, to: doc.role } },
          })
        }
        return doc
      },
    ],
    beforeLogin: [
      ({ req, user }) => {
        if (user.status === 'suspended') {
          throw new APIError(
            tIn(req.i18n?.language, 'errors.accountSuspended'),
            403,
            undefined,
            true,
          )
        }
        return user
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: t('users.fields.name') },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'customer',
      index: true,
      saveToJWT: true,
      label: t('users.fields.role'),
      options: ROLES.map((value) => ({ value, label: t(`users.roles.${value}`) })),
      access: { create: isOwnerField, update: isOwnerField },
      admin: { position: 'sidebar', description: t('users.descriptions.role') },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      label: t('users.fields.status'),
      options: [
        { value: 'active', label: t('users.statuses.active') },
        { value: 'suspended', label: t('users.statuses.suspended') },
      ],
      access: { create: isStaffField, update: isStaffField },
      admin: { position: 'sidebar', description: t('users.descriptions.status') },
    },
    {
      name: 'whatsapp',
      type: 'text',
      label: t('users.fields.whatsapp'),
      validate: validatePhone,
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? normalizePhone(value) : value),
        ],
      },
      admin: { description: t('users.descriptions.whatsapp') },
    },
    {
      name: 'preferredLanguage',
      type: 'select',
      required: true,
      defaultValue: DEFAULT_LOCALE,
      label: t('users.fields.preferredLanguage'),
      options: LOCALES.map((value) => ({
        value,
        label: t(`locales.${value}`),
      })),
    },
    {
      name: 'timezone',
      type: 'text',
      required: true,
      defaultValue: 'Europe/Paris',
      label: t('users.fields.timezone'),
      validate: validateTimeZone,
      admin: { description: t('users.descriptions.timezone') },
    },
  ],
}
