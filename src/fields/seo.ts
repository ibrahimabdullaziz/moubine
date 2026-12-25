import type { GroupField } from 'payload'

import { t } from '@/i18n/admin'

/**
 * Search engine overrides for a public page. Empty fields fall back to the page's own title,
 * summary and cover (plan 28), so editors only fill them to say something different.
 */
export function seoField(): GroupField {
  return {
    name: 'seo',
    type: 'group',
    label: t('seo.label'),
    admin: { description: t('seo.description') },
    fields: [
      {
        name: 'title',
        type: 'text',
        localized: true,
        maxLength: 70,
        label: t('seo.title'),
        admin: { description: t('seo.titleDescription') },
      },
      {
        name: 'description',
        type: 'textarea',
        localized: true,
        maxLength: 170,
        label: t('seo.descriptionField'),
        admin: { description: t('seo.descriptionDescription') },
      },
      {
        name: 'ogImage',
        type: 'upload',
        relationTo: 'media',
        label: t('seo.ogImage'),
        admin: { description: t('seo.ogImageDescription') },
      },
      {
        name: 'noindex',
        type: 'checkbox',
        defaultValue: false,
        label: t('seo.noindex'),
        admin: { description: t('seo.noindexDescription') },
      },
    ],
  }
}
