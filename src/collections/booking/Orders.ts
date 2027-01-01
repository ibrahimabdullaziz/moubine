import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
} from 'payload'

import { isStaff, nobody } from '@/access'
import { ORDER_STATUSES } from '@/domain/booking/status'
import { integerField } from '@/fields/number'
import { assignPublicNumber, explainConstraintErrors, guardStatus } from '@/hooks/booking'
import { t, tIn } from '@/i18n/admin'

import { CURRENCIES, LEDGER_REASONS, LOT_STATUSES, ORDER_PROVIDERS } from '../options'

const DATE_TIME = { date: { pickerAppearance: 'dayAndTime' as const } }

/**
 * A purchase. The amount is a copy taken when the order is made, so a later price change never
 * touches it. Only `markOrderPaid` (plan 21) moves an order to `paid` and adds the credit:
 * nobody edits an order by hand, staff included.
 */
export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: { singular: t('orders.singular'), plural: t('orders.plural') },
  admin: {
    group: t('groups.sales'),
    useAsTitle: 'number',
    description: t('descriptions.writtenByBooking'),
    defaultColumns: ['number', 'account', 'package', 'amountCents', 'status', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: { read: isStaff, create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['account', 'status'] }],
  hooks: {
    beforeChange: [guardStatus('order'), assignPublicNumber],
    afterError: [explainConstraintErrors],
  },
  fields: [
    {
      name: 'number',
      type: 'text',
      unique: true,
      label: t('fields.number'),
      admin: { readOnly: true, position: 'sidebar', description: t('descriptions.number') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'account',
          type: 'relationship',
          relationTo: 'users',
          required: true,
          label: t('fields.account'),
        },
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          label: t('fields.student'),
        },
        {
          name: 'package',
          type: 'relationship',
          relationTo: 'packages',
          label: t('fields.package'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        integerField({
          name: 'amountCents',
          required: true,
          min: 0,
          label: t('fields.amountCents'),
          admin: { description: t('descriptions.priceCents') },
        }),
        {
          name: 'currency',
          type: 'select',
          required: true,
          defaultValue: 'EUR',
          label: t('fields.currency'),
          options: CURRENCIES.map((value) => ({ value, label: value })),
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'awaiting_payment',
          label: t('fields.status'),
          options: ORDER_STATUSES.map((value) => ({
            value,
            label: t(`options.orderStatus.${value}`),
          })),
        },
        {
          name: 'provider',
          type: 'select',
          required: true,
          defaultValue: 'manual',
          label: t('fields.provider'),
          options: ORDER_PROVIDERS.map((value) => ({
            value,
            label: t(`options.provider.${value}`),
          })),
        },
      ],
    },
    {
      // A copy taken when the order is made: what was sold, at what price, for how long. A later
      // change to the package never touches an order that exists.
      type: 'row',
      fields: [
        {
          name: 'packageName',
          type: 'text',
          label: t('fields.packageName'),
          admin: { readOnly: true },
        },
        integerField({
          name: 'minutes',
          min: 1,
          label: t('fields.minutes'),
          admin: { readOnly: true },
        }),
        integerField({
          name: 'validityDays',
          min: 1,
          label: t('fields.validityDays'),
          admin: { readOnly: true },
        }),
      ],
    },
    {
      type: 'row',
      fields: [
        integerField({
          name: 'listPriceCents',
          min: 0,
          label: t('fields.listPriceCents'),
          admin: { readOnly: true },
        }),
        integerField({
          name: 'discountCents',
          min: 0,
          defaultValue: 0,
          label: t('fields.discountCents'),
          admin: { readOnly: true },
        }),
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'proofReceivedAt',
          type: 'date',
          label: t('fields.proofReceivedAt'),
          admin: DATE_TIME,
        },
        {
          name: 'proof',
          type: 'upload',
          relationTo: 'private-files',
          label: t('fields.proof'),
          admin: { description: t('descriptions.proof') },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'proofReceivedBy',
          type: 'relationship',
          relationTo: 'users',
          label: t('fields.proofReceivedBy'),
        },
        { name: 'paidAt', type: 'date', label: t('fields.paidAt'), admin: DATE_TIME },
        {
          name: 'confirmedBy',
          type: 'relationship',
          relationTo: 'users',
          label: t('fields.confirmedBy'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'transactionRef',
          type: 'text',
          label: t('fields.transactionRef'),
          admin: { description: t('descriptions.transactionRef') },
        },
        {
          name: 'receiptNumber',
          type: 'text',
          unique: true,
          label: t('fields.receiptNumber'),
          admin: { readOnly: true, description: t('descriptions.receiptNumber') },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'cancelledAt', type: 'date', label: t('fields.cancelledAt'), admin: DATE_TIME },
        { name: 'refundedAt', type: 'date', label: t('fields.refundedAt'), admin: DATE_TIME },
        integerField({ name: 'refundedCents', min: 0, label: t('fields.refundedCents') }),
      ],
    },
    { name: 'refundReason', type: 'text', label: t('fields.refundReason') },
  ],
}

/**
 * Minutes bought by one paid order, valid until `expiresAt`. What is left of a lot is the sum of
 * its ledger lines, never a stored number.
 */
export const CreditLots: CollectionConfig = {
  slug: 'credit-lots',
  labels: { singular: t('creditLots.singular'), plural: t('creditLots.plural') },
  admin: {
    group: t('groups.sales'),
    description: t('descriptions.writtenByBooking'),
    defaultColumns: ['student', 'minutes', 'expiresAt', 'status', 'order'],
  },
  defaultSort: 'expiresAt',
  access: { read: isStaff, create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['student', 'status', 'expiresAt'] }],
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          required: true,
          label: t('fields.student'),
        },
        { name: 'order', type: 'relationship', relationTo: 'orders', label: t('fields.order') },
      ],
    },
    {
      type: 'row',
      fields: [
        integerField({ name: 'minutes', required: true, min: 1, label: t('fields.minutes') }),
        {
          name: 'expiresAt',
          type: 'date',
          required: true,
          label: t('fields.expiresAt'),
          admin: DATE_TIME,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'active',
          label: t('fields.status'),
          options: LOT_STATUSES.map((value) => ({ value, label: t(`options.lotStatus.${value}`) })),
        },
      ],
    },
  ],
}

const appendOnly = (req: { i18n?: { language?: string } }) =>
  new APIError(tIn(req.i18n?.language, 'errors.ledgerAppendOnly'), 403, undefined, true)

/** Lines are added, never changed: even code running without access checks is refused. */
const refuseLedgerUpdate: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  if (operation !== 'create') throw appendOnly(req)
  return data
}

const refuseLedgerDelete: CollectionBeforeDeleteHook = ({ req }) => {
  throw appendOnly(req)
}

/** Plus or minus some minutes, never zero (a line that changes nothing is a mistake). */
const deltaMinutes = integerField({
  name: 'deltaMinutes',
  required: true,
  notZero: true,
  label: t('fields.deltaMinutes'),
  admin: { description: t('descriptions.deltaMinutes') },
})

/**
 * Every change to a balance, as a line: a purchase adds minutes, a booking takes them, a
 * cancellation in time gives them back. A balance is the sum of the lines. A mistake is fixed
 * with a new line the other way. The database also refuses an UPDATE or DELETE (trigger in the
 * plan 08 constraints migration) and the same booking debited twice for the same reason.
 */
export const CreditLedger: CollectionConfig = {
  slug: 'credit-ledger',
  labels: { singular: t('creditLedger.singular'), plural: t('creditLedger.plural') },
  admin: {
    group: t('groups.sales'),
    description: t('creditLedger.description'),
    defaultColumns: ['createdAt', 'student', 'deltaMinutes', 'reason', 'booking'],
  },
  defaultSort: '-createdAt',
  access: { read: isStaff, create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['student', 'createdAt'] }],
  hooks: {
    beforeChange: [refuseLedgerUpdate],
    beforeDelete: [refuseLedgerDelete],
    afterError: [explainConstraintErrors],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          required: true,
          label: t('fields.student'),
        },
        { name: 'lot', type: 'relationship', relationTo: 'credit-lots', label: t('fields.lot') },
        {
          name: 'booking',
          type: 'relationship',
          relationTo: 'bookings',
          label: t('fields.booking'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        deltaMinutes,
        {
          name: 'reason',
          type: 'select',
          required: true,
          label: t('fields.ledgerReason'),
          options: LEDGER_REASONS.map((value) => ({
            value,
            label: t(`options.ledgerReason.${value}`),
          })),
        },
        {
          name: 'createdBy',
          type: 'relationship',
          relationTo: 'users',
          label: t('fields.createdBy'),
        },
      ],
    },
    { name: 'note', type: 'text', label: t('fields.note') },
  ],
}
