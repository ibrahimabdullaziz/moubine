import type { CollectionConfig } from 'payload'

import { anyone, isStaff } from '@/access'
import { integerField } from '@/fields/number'
import { placeholderField } from '@/fields/placeholder'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { t } from '@/i18n/admin'

import { contentHooks } from './content'
import { FAQ_TOPICS } from './options'

/**
 * Questions and answers, shown on courses, pricing and pages, and as FAQPage data (plan 29).
 * The answer starts with the direct reply in one or two sentences.
 */
export const Faqs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: t('faqs.singular'), plural: t('faqs.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'question',
    defaultColumns: ['question', 'topic', 'publishedLocales'],
  },
  defaultSort: 'order',
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('faqs', { required: ['question', 'answer'] }),
  fields: [
    {
      name: 'question',
      type: 'text',
      required: true,
      localized: true,
      label: t('fields.question'),
    },
    {
      name: 'answer',
      type: 'textarea',
      required: true,
      localized: true,
      label: t('fields.answer'),
      admin: { description: t('descriptions.answer') },
    },
    {
      name: 'topic',
      type: 'select',
      required: true,
      defaultValue: 'general',
      index: true,
      label: t('fields.topic'),
      options: FAQ_TOPICS.map((value) => ({ value, label: t(`options.topic.${value}`) })),
      admin: { position: 'sidebar' },
    },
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
