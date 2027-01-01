import type { CollectionConfig } from 'payload'

import { isOwner, nobody } from '@/access'
import { t } from '@/i18n/admin'

export const AUDIT_ACTIONS = {
  'user.role_changed': 'auditLog.actions.userRoleChanged',
  'credit.adjusted': 'auditLog.actions.creditAdjusted',
  'settings.transfer_changed': 'auditLog.actions.transferChanged',
  'order.paid': 'auditLog.actions.orderPaid',
  'order.refunded': 'auditLog.actions.orderRefunded',
} as const

export type AuditAction = keyof typeof AUDIT_ACTIONS

/**
 * Who did what and when, for roles, orders and credit. Rows are written by the server only
 * (see src/audit/writeAudit.ts) and nobody can edit or delete them, the owner included.
 */
export const AuditLog: CollectionConfig = {
  slug: 'audit-log',
  labels: { singular: t('auditLog.singular'), plural: t('auditLog.plural') },
  admin: {
    group: t('groups.settings'),
    description: t('auditLog.descriptions.collection'),
    defaultColumns: ['createdAt', 'action', 'actor', 'entity'],
    useAsTitle: 'action',
  },
  access: {
    read: isOwner,
    create: nobody,
    update: nobody,
    delete: nobody,
  },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'action',
      type: 'select',
      required: true,
      index: true,
      label: t('auditLog.fields.action'),
      options: Object.entries(AUDIT_ACTIONS).map(([value, key]) => ({ value, label: t(key) })),
    },
    { name: 'entity', type: 'text', required: true, label: t('auditLog.fields.entity') },
    {
      name: 'entityId',
      type: 'text',
      required: true,
      index: true,
      label: t('auditLog.fields.entityId'),
    },
    {
      name: 'actor',
      type: 'relationship',
      relationTo: 'users',
      label: t('auditLog.fields.actor'),
    },
    { name: 'actorRole', type: 'text', label: t('auditLog.fields.actorRole') },
    { name: 'changes', type: 'json', label: t('auditLog.fields.changes') },
  ],
}
