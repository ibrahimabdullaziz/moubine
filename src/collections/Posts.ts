import type { CollectionConfig } from 'payload'

import { isStaff, publicPublished } from '@/access'
import { richTextField } from '@/blocks/richText'
import { placeholderField } from '@/fields/placeholder'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { t } from '@/i18n/admin'

import { contentHooks, DRAFTS, previewUrl } from './content'
import { POST_CATEGORIES } from './options'

/**
 * Blog articles. The author and reviewer are real teacher profiles, and the update date is set
 * by the author on purpose (plan 16), not on every save.
 */
export const Posts: CollectionConfig = {
  slug: 'posts',
  labels: { singular: t('posts.singular'), plural: t('posts.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'author', '_status', 'publishedLocales'],
    preview: previewUrl('posts'),
  },
  defaultSort: '-publishedAt',
  versions: DRAFTS,
  access: { read: publicPublished, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('posts', { required: ['title', 'slug', 'excerpt'] }),
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: t('fields.title') },
    {
      name: 'excerpt',
      type: 'textarea',
      required: true,
      localized: true,
      label: t('fields.excerpt'),
      admin: { description: t('descriptions.excerpt') },
    },
    { name: 'cover', type: 'upload', relationTo: 'media', label: t('fields.cover') },
    {
      type: 'tabs',
      tabs: [
        {
          label: t('posts.tabs.content'),
          fields: [
            richTextField('body', t('fields.body'), { required: true }),
            {
              name: 'relatedCourses',
              type: 'relationship',
              relationTo: 'courses',
              hasMany: true,
              label: t('fields.relatedCourses'),
              admin: { description: t('descriptions.relatedCourses') },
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
      name: 'category',
      type: 'select',
      required: true,
      index: true,
      label: t('fields.category'),
      options: POST_CATEGORIES.map((value) => ({ value, label: t(`options.category.${value}`) })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'teachers',
      required: true,
      label: t('fields.author'),
      admin: { position: 'sidebar' },
    },
    {
      name: 'reviewer',
      type: 'relationship',
      relationTo: 'teachers',
      label: t('fields.reviewer'),
      admin: { position: 'sidebar', description: t('descriptions.reviewer') },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      label: t('fields.publishedAt'),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayOnly' } },
    },
    {
      name: 'contentUpdatedAt',
      type: 'date',
      label: t('fields.contentUpdatedAt'),
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly' },
        description: t('descriptions.contentUpdatedAt'),
      },
    },
  ],
}
