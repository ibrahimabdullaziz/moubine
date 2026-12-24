import type { CollectionConfig } from 'payload'

import { anyone, isStaff } from '@/access'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { t } from '@/i18n/admin'

import { contentHooks } from './content'
import { LEVELS, RESOURCE_ACCESS, RESOURCE_TYPES } from './options'

/**
 * Free resources: each has its own HTML page explaining it, with the download inside (plan 16).
 * Only `public` access is served for now; `registered` and `subscribers` come later.
 */
export const Resources: CollectionConfig = {
  slug: 'resources',
  labels: { singular: t('resources.singular'), plural: t('resources.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'access', 'publishedLocales'],
  },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('resources', { required: ['title', 'slug', 'description'] }),
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: t('fields.title') },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      localized: true,
      label: t('fields.description'),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'type',
          type: 'select',
          required: true,
          label: t('fields.type'),
          options: RESOURCE_TYPES.map((value) => ({
            value,
            label: t(`options.resourceType.${value}`),
          })),
        },
        {
          name: 'access',
          type: 'select',
          required: true,
          defaultValue: 'public',
          label: t('fields.access'),
          options: RESOURCE_ACCESS.map((value) => ({
            value,
            label: t(`options.resourceAccess.${value}`),
          })),
          admin: { description: t('descriptions.resourceAccess') },
        },
      ],
    },
    {
      name: 'file',
      type: 'upload',
      relationTo: 'documents',
      required: true,
      label: t('fields.file'),
      admin: { description: t('descriptions.file') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'subject',
          type: 'relationship',
          relationTo: 'subjects',
          label: t('fields.subject'),
        },
        {
          name: 'level',
          type: 'select',
          label: t('fields.level'),
          options: LEVELS.map((value) => ({ value, label: t(`options.level.${value}`) })),
        },
      ],
    },
    seoField(),
    slugField({ from: 'title' }),
    publishedLocalesField(),
  ],
}
