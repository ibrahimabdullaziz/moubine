import type { CollectionConfig } from 'payload'

import { isStaff, publicPublished } from '@/access'
import { richTextField } from '@/blocks/richText'
import { integerField } from '@/fields/number'
import { placeholderField } from '@/fields/placeholder'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { keepWhenReferenced } from '@/hooks/keepReferenced'
import { t } from '@/i18n/admin'

import { contentHooks, DRAFTS, previewUrl } from './content'
import { AUDIENCES, FORMATS, LEVELS } from './options'

/** A course with sessions or groups is archived, never deleted (bookings hang off sessions). */
const keepCoursesWithBookings = keepWhenReferenced(
  [
    { collection: 'sessions', field: 'course' },
    { collection: 'cohorts', field: 'course' },
  ],
  'errors.courseHasBookings',
)

export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: { singular: t('courses.singular'), plural: t('courses.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'subject', 'audience', 'level', '_status', 'publishedLocales'],
    preview: previewUrl('courses'),
  },
  defaultSort: 'order',
  versions: DRAFTS,
  access: { read: publicPublished, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('courses', {
    required: ['title', 'slug', 'summary'],
    extra: { beforeDelete: [keepCoursesWithBookings] },
  }),
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: t('fields.title') },
    {
      type: 'row',
      fields: [
        {
          name: 'subject',
          type: 'relationship',
          relationTo: 'subjects',
          required: true,
          index: true,
          label: t('fields.subject'),
        },
        {
          name: 'audience',
          type: 'select',
          required: true,
          index: true,
          label: t('fields.audience'),
          options: AUDIENCES.map((value) => ({ value, label: t(`options.audience.${value}`) })),
        },
        {
          name: 'level',
          type: 'select',
          required: true,
          label: t('fields.level'),
          options: LEVELS.map((value) => ({ value, label: t(`options.level.${value}`) })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'format',
          type: 'select',
          required: true,
          defaultValue: 'individual',
          label: t('fields.format'),
          options: FORMATS.map((value) => ({ value, label: t(`options.format.${value}`) })),
        },
        integerField({
          name: 'durationMinutes',
          min: 15,
          max: 180,
          label: t('fields.durationMinutes'),
          admin: { description: t('descriptions.durationMinutes') },
        }),
      ],
    },
    {
      name: 'summary',
      type: 'textarea',
      localized: true,
      required: true,
      label: t('fields.summary'),
      admin: { description: t('descriptions.summary') },
    },
    {
      name: 'forWhom',
      type: 'text',
      localized: true,
      label: t('fields.forWhom'),
      admin: { description: t('descriptions.forWhom') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'cover',
          type: 'upload',
          relationTo: 'media',
          label: t('fields.cover'),
        },
        {
          name: 'archText',
          type: 'text',
          label: t('fields.archText'),
          admin: { description: t('descriptions.archText'), rtl: true },
        },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: t('courses.tabs.content'),
          fields: [
            richTextField('body', t('fields.body')),
            {
              name: 'outcomes',
              type: 'array',
              localized: true,
              maxRows: 5,
              label: t('fields.outcomes'),
              labels: { singular: t('fields.outcome'), plural: t('fields.outcomes') },
              admin: { description: t('descriptions.outcomes') },
              fields: [{ name: 'text', type: 'text', required: true, label: t('fields.text') }],
            },
            {
              name: 'syllabus',
              type: 'array',
              localized: true,
              label: t('fields.syllabus'),
              labels: { singular: t('fields.stage'), plural: t('fields.syllabus') },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, label: t('fields.title') },
                    {
                      name: 'glyph',
                      type: 'text',
                      label: t('fields.stageGlyph'),
                      admin: { description: t('descriptions.stageGlyph'), rtl: true },
                    },
                  ],
                },
                { name: 'description', type: 'textarea', label: t('fields.description') },
              ],
            },
            {
              name: 'prerequisites',
              type: 'textarea',
              localized: true,
              label: t('fields.prerequisites'),
            },
            {
              name: 'materials',
              type: 'relationship',
              relationTo: 'resources',
              hasMany: true,
              label: t('fields.materials'),
              admin: { description: t('descriptions.materials') },
            },
            {
              name: 'faqs',
              type: 'relationship',
              relationTo: 'faqs',
              hasMany: true,
              label: t('fields.faqs'),
            },
          ],
        },
        { label: t('seo.label'), fields: [seoField()] },
      ],
    },
    slugField({ from: 'title' }),
    publishedLocalesField(),
    placeholderField(),
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: t('fields.archived'),
      admin: { position: 'sidebar', description: t('descriptions.archived') },
    },
    integerField({
      name: 'order',
      defaultValue: 0,
      label: t('fields.order'),
      admin: { position: 'sidebar', description: t('descriptions.order') },
    }),
  ],
}
