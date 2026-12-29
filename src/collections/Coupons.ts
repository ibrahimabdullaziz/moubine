import type { CollectionConfig, Validate } from 'payload'

import { isStaff } from '@/access'
import { integerField } from '@/fields/number'
import { t, tIn } from '@/i18n/admin'

const KINDS = ['percent', 'fixed'] as const

/** A percentage is 1 to 100; a fixed amount is in cents, so only the sign is checked here. */
const validatePercentValue = (
  value: number | number[] | null | undefined,
  { siblingData, req }: Parameters<Validate>[1],
): string | true =>
  (siblingData as { kind?: string }).kind === 'percent' &&
  (typeof value !== 'number' || value < 1 || value > 100)
    ? tIn(req.i18n?.language, 'errors.couponPercent')
    : true

/**
 * Promo codes (plan 14). Off by default and never readable by visitors: a code is checked on the
 * server when an order is made (plan 21), which keeps the original price, the discount and the
 * final price. Whether any code is accepted at all is the `couponsEnabled` setting.
 */
export const Coupons: CollectionConfig = {
  slug: 'coupons',
  labels: { singular: t('coupons.singular'), plural: t('coupons.plural') },
  admin: {
    group: t('groups.sales'),
    useAsTitle: 'code',
    description: t('coupons.description'),
    defaultColumns: ['code', 'kind', 'value', 'active', 'endsAt'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  fields: [
    {
      name: 'code',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: t('coupons.fields.code'),
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value),
        ],
      },
      admin: { description: t('coupons.descriptions.code') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'kind',
          type: 'select',
          required: true,
          defaultValue: 'percent',
          label: t('coupons.fields.kind'),
          options: KINDS.map((value) => ({ value, label: t(`coupons.kinds.${value}`) })),
        },
        {
          ...integerField({
            name: 'discountValue',
            required: true,
            min: 1,
            label: t('coupons.fields.value'),
            admin: { description: t('coupons.descriptions.value') },
          }),
          validate: validatePercentValue as never,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'startsAt', type: 'date', label: t('coupons.fields.startsAt') },
        {
          name: 'endsAt',
          type: 'date',
          label: t('coupons.fields.endsAt'),
          validate: ((
            value: string | null | undefined,
            { siblingData, req }: Parameters<Validate>[1],
          ) => {
            const start = (siblingData as { startsAt?: string }).startsAt
            return value && start && new Date(value) <= new Date(start)
              ? tIn(req.i18n?.language, 'errors.couponDates')
              : true
          }) as never,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        integerField({
          name: 'maxUses',
          min: 1,
          label: t('coupons.fields.maxUses'),
          admin: { description: t('coupons.descriptions.maxUses') },
        }),
        {
          name: 'oncePerAccount',
          type: 'checkbox',
          defaultValue: true,
          label: t('coupons.fields.oncePerAccount'),
        },
      ],
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: false,
      label: t('coupons.fields.active'),
      admin: { position: 'sidebar', description: t('coupons.descriptions.active') },
    },
  ],
}
