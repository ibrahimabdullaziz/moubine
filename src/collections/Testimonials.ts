import {
  APIError,
  type Access,
  type CollectionBeforeChangeHook,
  type CollectionConfig,
} from 'payload'

import { isStaff, isStaffField, isStaffUser } from '@/access'
import { tIn, t } from '@/i18n/admin'

import { contentHooks } from './content'
import { publishedLocalesField } from '@/fields/publishedLocales'
import { TESTIMONIAL_RELATIONS, TESTIMONIAL_SOURCES } from './options'

/** Visitors only ever see testimonials whose author agreed to publication. */
const readTestimonials: Access = ({ req }) =>
  isStaffUser(req.user) || { consentConfirmed: { equals: true } }

/** True when this testimonial may be published in some language. */
export function canPublishTestimonial(data: {
  publishedLocales?: readonly string[] | null
  consentConfirmed?: boolean | null
}): boolean {
  return !data.publishedLocales?.length || data.consentConfirmed === true
}

/** No publication without the author's recorded consent. */
const requireConsent: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const merged = {
    publishedLocales: data.publishedLocales ?? originalDoc?.publishedLocales,
    consentConfirmed: data.consentConfirmed ?? originalDoc?.consentConfirmed,
  }
  if (!canPublishTestimonial(merged)) {
    throw new APIError(tIn(req.i18n?.language, 'errors.consentRequired'), 400, undefined, true)
  }
  return data
}

/**
 * Real words from real students or parents, never invented (CLAUDE.md). The section stays hidden
 * on the site until there are some.
 */
export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: { singular: t('testimonials.singular'), plural: t('testimonials.plural') },
  admin: {
    group: t('groups.content'),
    useAsTitle: 'name',
    defaultColumns: ['name', 'relation', 'consentConfirmed', 'publishedLocales'],
  },
  access: { read: readTestimonials, create: isStaff, update: isStaff, delete: isStaff },
  hooks: contentHooks('testimonials', {
    required: ['name', 'quote'],
    extra: { beforeChange: [requireConsent] },
  }),
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          label: t('fields.name'),
          admin: { description: t('descriptions.testimonialName') },
        },
        {
          name: 'relation',
          type: 'select',
          required: true,
          label: t('fields.relation'),
          options: TESTIMONIAL_RELATIONS.map((value) => ({
            value,
            label: t(`options.relation.${value}`),
          })),
        },
      ],
    },
    {
      name: 'quote',
      type: 'textarea',
      required: true,
      localized: true,
      label: t('fields.quote'),
      admin: { description: t('descriptions.quote') },
    },
    publishedLocalesField({ defaultValue: [] }),
    {
      name: 'consentConfirmed',
      type: 'checkbox',
      defaultValue: false,
      label: t('fields.consentConfirmed'),
      admin: { position: 'sidebar', description: t('descriptions.consentConfirmed') },
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      label: t('fields.source'),
      options: TESTIMONIAL_SOURCES.map((value) => ({ value, label: t(`options.source.${value}`) })),
      access: { read: isStaffField },
      admin: { position: 'sidebar', description: t('descriptions.source') },
    },
  ],
}
