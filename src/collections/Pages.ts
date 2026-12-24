import type { CollectionConfig } from 'payload'

import { isStaff, publicPublished } from '@/access'
import { PAGE_BLOCKS } from '@/blocks/pageBlocks'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { seoField } from '@/fields/seo'
import { slugField } from '@/fields/slug'
import { t } from '@/i18n/admin'

import { contentHooks, DRAFTS, previewUrl } from './content'

/** Simple pages the client builds from a few approved blocks, at /{slug} in each language. */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: t('pages.singular'), plural: t('pages.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'publishedLocales'],
    preview: previewUrl('pages'),
  },
  versions: DRAFTS,
  access: { read: publicPublished, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('pages', { required: ['title', 'slug'] }),
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: t('fields.title') },
    {
      type: 'tabs',
      tabs: [
        {
          label: t('pages.tabs.content'),
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              localized: true,
              label: t('fields.layout'),
              blocks: PAGE_BLOCKS,
            },
          ],
        },
        { label: t('seo.label'), fields: [seoField()] },
      ],
    },
    slugField({ from: 'title' }),
    publishedLocalesField(),
  ],
}
