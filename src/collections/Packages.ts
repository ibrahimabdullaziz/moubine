import type { CollectionConfig } from 'payload'

import { anyone, isStaff } from '@/access'
import { integerField } from '@/fields/number'
import { placeholderField } from '@/fields/placeholder'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { t } from '@/i18n/admin'

import { contentHooks } from './content'
import { CURRENCIES, FORMATS } from './options'

/**
 * What a customer buys: minutes of lessons, valid for some days, at a price in cents.
 * The price per lesson is computed, never typed (plan 14). An order keeps its own copy of the
 * price, so changing it here never changes a past order (plan 21).
 */
export const Packages: CollectionConfig = {
  slug: 'packages',
  labels: { singular: t('packages.singular'), plural: t('packages.plural') },
  admin: {
    group: t('groups.sales'),
    useAsTitle: 'name',
    defaultColumns: ['name', 'minutes', 'priceCents', 'active', 'publishedLocales'],
  },
  defaultSort: 'order',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('packages', { required: ['name'] }),
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: t('fields.name') },
    {
      name: 'tagline',
      type: 'text',
      localized: true,
      label: t('fields.tagline'),
      admin: { description: t('descriptions.tagline') },
    },
    {
      type: 'row',
      fields: [
        integerField({
          name: 'minutes',
          required: true,
          min: 15,
          label: t('fields.minutes'),
          admin: { description: t('descriptions.minutes') },
        }),
        integerField({
          name: 'lessonMinutes',
          required: true,
          min: 15,
          max: 180,
          defaultValue: 60,
          label: t('fields.lessonMinutes'),
          admin: { description: t('descriptions.lessonMinutes') },
        }),
        integerField({
          name: 'validityDays',
          required: true,
          min: 1,
          label: t('fields.validityDays'),
          admin: { description: t('descriptions.validityDays') },
        }),
      ],
    },
    {
      type: 'row',
      fields: [
        integerField({
          name: 'priceCents',
          required: true,
          min: 0,
          label: t('fields.priceCents'),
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
          name: 'kind',
          type: 'select',
          required: true,
          defaultValue: 'individual',
          label: t('fields.kind'),
          options: FORMATS.map((value) => ({ value, label: t(`options.format.${value}`) })),
        },
      ],
    },
    {
      name: 'subjects',
      type: 'relationship',
      relationTo: 'subjects',
      hasMany: true,
      label: t('fields.subjects'),
      admin: { description: t('descriptions.packageSubjects') },
    },
    publishedLocalesField(),
    placeholderField(),
    {
      name: 'highlighted',
      type: 'checkbox',
      defaultValue: false,
      label: t('fields.highlighted'),
      admin: { position: 'sidebar', description: t('descriptions.highlighted') },
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      label: t('fields.active'),
      admin: { position: 'sidebar', description: t('descriptions.packageActive') },
    },
    integerField({
      name: 'order',
      defaultValue: 0,
      label: t('fields.order'),
      admin: { position: 'sidebar', description: t('descriptions.order') },
    }),
  ],
}
