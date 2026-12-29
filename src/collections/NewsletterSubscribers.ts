import type { CollectionConfig } from 'payload'

import { isStaff, nobody } from '@/access'
import { t } from '@/i18n/admin'

export const SUBSCRIBER_STATUSES = ['pending', 'confirmed', 'unsubscribed'] as const

/**
 * Newsletter sign-ups with double opt-in (plan 16): an address is `pending` until its owner
 * clicks the link in the confirmation e-mail. The sentence the visitor agreed to and the time
 * are kept with it. Written by the server only: the public API cannot create, read or change a
 * row, and nobody edits one by hand (only delete, when a person asks to be erased).
 */
export const NewsletterSubscribers: CollectionConfig = {
  slug: 'newsletter-subscribers',
  labels: {
    singular: t('newsletterSubscribers.singular'),
    plural: t('newsletterSubscribers.plural'),
  },
  admin: {
    group: t('groups.people'),
    description: t('newsletterSubscribers.description'),
    useAsTitle: 'email',
    defaultColumns: ['email', 'status', 'language', 'confirmedAt'],
  },
  access: { read: isStaff, create: nobody, update: nobody, delete: isStaff },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'email',
      type: 'email',
      required: true,
      unique: true,
      label: t('newsletterSubscribers.fields.email'),
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      label: t('newsletterSubscribers.fields.status'),
      options: SUBSCRIBER_STATUSES.map((value) => ({
        value,
        label: t(`newsletterSubscribers.statuses.${value}`),
      })),
    },
    {
      name: 'language',
      type: 'select',
      required: true,
      options: ['fr', 'ar', 'en'],
      label: t('newsletterSubscribers.fields.language'),
    },
    {
      name: 'consentText',
      type: 'textarea',
      required: true,
      label: t('newsletterSubscribers.fields.consentText'),
    },
    {
      name: 'consentAt',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
      label: t('newsletterSubscribers.fields.consentAt'),
    },
    {
      name: 'confirmedAt',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' } },
      label: t('newsletterSubscribers.fields.confirmedAt'),
    },
  ],
}
