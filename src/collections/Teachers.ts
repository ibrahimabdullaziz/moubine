import type { CollectionConfig } from 'payload'

import { anyone, isStaff, isStaffField } from '@/access'
import { richTextField } from '@/blocks/richText'
import { placeholderField } from '@/fields/placeholder'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { validateTimeZone } from '@/fields/validators'
import { keepWhenReferenced } from '@/hooks/keepReferenced'
import { t } from '@/i18n/admin'
import { LOCALES } from '@/i18n/locales'

import { contentHooks } from './content'
import { GENDERS } from './options'

/**
 * A teacher's public profile. The login account is the separate `user` link: the page never
 * shows the account, and the account never shows on the page.
 */
export const Teachers: CollectionConfig = {
  slug: 'teachers',
  labels: { singular: t('teachers.singular'), plural: t('teachers.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'name',
    defaultColumns: ['name', 'headline', 'active', 'publishedLocales'],
  },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('teachers', {
    required: ['name', 'slug', 'headline'],
    // A teacher with sessions or hours is made inactive, never deleted.
    extra: {
      beforeDelete: [
        keepWhenReferenced(
          ['sessions', 'cohorts', 'availability-rules', 'availability-exceptions'].map(
            (collection) => ({ collection, field: 'teacher' }),
          ),
          'errors.teacherInUse',
        ),
      ],
    },
  }),
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: t('fields.name') },
        {
          name: 'gender',
          type: 'select',
          required: true,
          label: t('fields.gender'),
          options: GENDERS.map((value) => ({ value, label: t(`options.gender.${value}`) })),
          admin: { description: t('descriptions.gender') },
        },
      ],
    },
    {
      name: 'headline',
      type: 'text',
      localized: true,
      required: true,
      label: t('fields.headline'),
      admin: { description: t('descriptions.headline') },
    },
    richTextField('bio', t('fields.bio')),
    {
      name: 'credentials',
      type: 'array',
      localized: true,
      label: t('fields.credentials'),
      labels: { singular: t('fields.credential'), plural: t('fields.credentials') },
      admin: { description: t('descriptions.credentials') },
      fields: [{ name: 'text', type: 'text', required: true, label: t('fields.text') }],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'languages',
          type: 'select',
          hasMany: true,
          label: t('fields.languages'),
          options: LOCALES.map((value) => ({ value, label: t(`locales.${value}`) })),
        },
        {
          name: 'subjects',
          type: 'relationship',
          relationTo: 'subjects',
          hasMany: true,
          label: t('fields.subjects'),
        },
      ],
    },
    { name: 'photo', type: 'upload', relationTo: 'media', label: t('fields.photo') },
    {
      name: 'timezone',
      type: 'text',
      required: true,
      defaultValue: 'Europe/Paris',
      label: t('fields.timezone'),
      validate: validateTimeZone,
      admin: { description: t('descriptions.timezone') },
    },
    seoField(),
    // One address for every language: a person's name does not change with the language.
    slugField({ from: 'name', localized: false }),
    publishedLocalesField(),
    placeholderField(),
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      label: t('fields.active'),
      admin: { position: 'sidebar', description: t('descriptions.teacherActive') },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      unique: true,
      label: t('fields.user'),
      filterOptions: { role: { equals: 'teacher' } },
      // The login account stays private: visitors only see the profile.
      access: { read: isStaffField },
      admin: { position: 'sidebar', description: t('descriptions.teacherUser') },
    },
  ],
}
