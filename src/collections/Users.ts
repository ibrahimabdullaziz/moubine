import {
  APIError,
  AuthenticationError,
  type Access,
  type CollectionBeforeChangeHook,
  type CollectionBeforeOperationHook,
  type CollectionBeforeValidateHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
  type Field,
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
import { passwordProblem } from '@/domain/people/account'
import { normalizePhone } from '@/domain/people/contact'
import { accountMail } from '@/emails/accountMail'
import { validatePhone, validateTimeZone } from '@/fields/validators'
import { t, tIn, type AdminKey } from '@/i18n/admin'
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

/** A password of 10 characters or more that is not one of the usual ones, on every way in: the
 * sign-up page, the API and the admin panel. */
const strongPassword: CollectionBeforeValidateHook = ({ data, req }) => {
  if (typeof data?.password !== 'string') return data
  const problem = passwordProblem(data.password, data.email)
  if (problem) {
    const key = {
      short: 'errors.passwordShort',
      common: 'errors.passwordCommon',
      email: 'errors.passwordEmail',
    } as const
    throw new APIError(tIn(req.i18n?.language, key[problem]), 400, undefined, true)
  }
  return data
}

/** The reset link sets the password without going through the update hooks: check it here. */
const strongPasswordOnReset: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation !== 'resetPassword') return args
  const password = (args as { data?: { password?: unknown } }).data?.password
  const problem = typeof password === 'string' ? passwordProblem(password) : 'short'
  if (problem) {
    const key = {
      short: 'errors.passwordShort',
      common: 'errors.passwordCommon',
      email: 'errors.passwordEmail',
    } as const
    throw new APIError(tIn(req.i18n?.language, key[problem]), 400, undefined, true)
  }
  return args
}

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

/** A consent field: filled at sign-up by the server, read-only everywhere else. */
function consentField(name: string, type: 'date' | 'text'): Field {
  return {
    name,
    type,
    label: t(`users.fields.${name}` as AdminKey),
    access: { create: () => false, update: () => false },
    admin: { readOnly: true },
  } as Field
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
    // The links in both e-mails open pages of the site, in the language the person chose.
    verify: {
      generateEmailSubject: ({ user }) => accountMail('verify', user).subject,
      generateEmailHTML: ({ token, user }) => accountMail('verify', user, token).html,
    },
    forgotPassword: {
      generateEmailSubject: (args) => accountMail('reset', args?.user).subject,
      generateEmailHTML: (args) => accountMail('reset', args?.user, args?.token).html,
    },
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
    beforeOperation: [strongPasswordOnReset],
    beforeValidate: [strongPassword],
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
        // A guest account (a trial request) has no password anyone knows.
        if (user.guest) {
          throw new AuthenticationError(req.t)
        }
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
      name: 'guest',
      type: 'checkbox',
      defaultValue: false,
      label: t('users.fields.guest'),
      access: { create: isStaffField, update: isStaffField },
      admin: { position: 'sidebar', description: t('users.descriptions.guest') },
    },
    {
      name: 'whatsappVerified',
      type: 'checkbox',
      defaultValue: false,
      label: t('users.fields.whatsappVerified'),
      access: { create: isStaffField, update: isStaffField },
      admin: { position: 'sidebar', description: t('users.descriptions.whatsappVerified') },
    },
    {
      // What the person agreed to at sign-up, with the words they saw and the time. Written by
      // the sign-up page only: nobody edits it, not even through the API.
      name: 'consents',
      type: 'group',
      label: t('users.fields.consents'),
      admin: { description: t('users.descriptions.consents') },
      fields: [
        consentField('whatsappConsentAt', 'date'),
        consentField('whatsappConsentText', 'text'),
        consentField('marketingConsentAt', 'date'),
        consentField('marketingConsentText', 'text'),
        consentField('adultConfirmedAt', 'date'),
      ],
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
