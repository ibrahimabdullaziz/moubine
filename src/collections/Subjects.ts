import type { CollectionConfig } from 'payload'

import { anyone, isStaff } from '@/access'
import { richTextField } from '@/blocks/richText'
import { integerField } from '@/fields/number'
import { placeholderField } from '@/fields/placeholder'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { redirectCoursesOnSubjectChange } from '@/hooks/slugRedirects'
import { t } from '@/i18n/admin'

import { contentHooks } from './content'
import { SUBJECT_ICONS } from './options'

/** Quran, Arabic…: each has its own page listing its courses (plan 12). */
export const Subjects: CollectionConfig = {
  slug: 'subjects',
  labels: { singular: t('subjects.singular'), plural: t('subjects.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'order', 'publishedLocales'],
  },
  defaultSort: 'order',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('subjects', {
    required: ['name', 'slug'],
    extra: { afterChange: [redirectCoursesOnSubjectChange] },
  }),
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: t('fields.name') },
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: t('fields.description'),
    },
    {
      name: 'icon',
      type: 'select',
      label: t('fields.icon'),
      options: SUBJECT_ICONS.map((value) => ({ value, label: t(`options.icon.${value}`) })),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'archWord',
          type: 'text',
          label: t('fields.archWord'),
          admin: { description: t('descriptions.archWord'), rtl: true },
        },
        {
          name: 'cardLink',
          type: 'text',
          localized: true,
          label: t('fields.cardLink'),
          admin: { description: t('descriptions.cardLink') },
        },
      ],
    },
    richTextField('body', t('fields.subjectBody'), {
      admin: { description: t('descriptions.subjectBody') },
    }),
    seoField(),
    slugField({ from: 'name' }),
    publishedLocalesField(),
    placeholderField(),
    integerField({
      name: 'order',
      defaultValue: 0,
      label: t('fields.order'),
      admin: { position: 'sidebar', description: t('descriptions.order') },
    }),
  ],
}
