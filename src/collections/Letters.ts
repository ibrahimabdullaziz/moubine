import type { CollectionConfig } from 'payload'

import { anyone, isStaff, nobody } from '@/access'
import { integerField } from '@/fields/number'
import { revalidateCollection } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'

/**
 * The 28 letters of the alphabet, created once by a migration from docs/design/letters.json.
 * Editors fix names and articulation (after the teacher's review) but never add or remove one:
 * the letters ring and each student's progress (plan 08) count on exactly these 28.
 */
export const Letters: CollectionConfig = {
  slug: 'letters',
  labels: { singular: t('letters.singular'), plural: t('letters.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'glyph',
    description: t('letters.description'),
    defaultColumns: ['order', 'glyph', 'name', 'articulation'],
    pagination: { defaultLimit: 28 },
  },
  defaultSort: 'order',
  access: { read: anyone, create: nobody, update: isStaff, delete: nobody },
  hooks: revalidateCollection('letters'),
  fields: [
    {
      type: 'row',
      fields: [
        integerField({
          name: 'order',
          required: true,
          unique: true,
          min: 1,
          max: 28,
          label: t('fields.order'),
          admin: { readOnly: true },
        }),
        {
          name: 'glyph',
          type: 'text',
          required: true,
          unique: true,
          label: t('fields.glyph'),
          admin: { readOnly: true, rtl: true },
        },
      ],
    },
    { name: 'name', type: 'text', required: true, localized: true, label: t('fields.name') },
    {
      name: 'articulation',
      type: 'textarea',
      localized: true,
      label: t('fields.articulation'),
      admin: { description: t('descriptions.articulation') },
    },
    {
      name: 'forms',
      type: 'group',
      label: t('fields.forms'),
      admin: { description: t('descriptions.forms') },
      fields: [
        {
          type: 'row',
          fields: (['isolated', 'initial', 'medial', 'final'] as const).map((name) => ({
            name,
            type: 'text' as const,
            label: t(`fields.${name}`),
            admin: { rtl: true },
          })),
        },
      ],
    },
  ],
}
