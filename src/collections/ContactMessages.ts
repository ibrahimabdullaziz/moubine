import type { CollectionConfig } from 'payload'

import { isStaff, nobody } from '@/access'
import { t } from '@/i18n/admin'

export const EMAIL_STATUSES = ['pending', 'sent', 'failed', 'notConfigured'] as const
export type EmailStatus = (typeof EMAIL_STATUSES)[number]

/**
 * Messages from the contact form (plan 15), saved before any e-mail is sent so that none is lost
 * when the e-mail service is down. Written by the server action only: the public API cannot
 * create, read or change a message. Staff read them here and may delete one when asked.
 */
export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  labels: { singular: t('contactMessages.singular'), plural: t('contactMessages.plural') },
  admin: {
    group: t('groups.people'),
    description: t('contactMessages.description'),
    useAsTitle: 'name',
    defaultColumns: ['createdAt', 'name', 'email', 'emailStatus'],
  },
  access: { read: isStaff, create: nobody, update: nobody, delete: isStaff },
  defaultSort: '-createdAt',
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 120, label: t('fields.name') },
    {
      name: 'email',
      type: 'email',
      required: true,
      index: true,
      label: t('contactMessages.fields.email'),
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      maxLength: 3000,
      label: t('contactMessages.fields.message'),
    },
    {
      name: 'language',
      type: 'select',
      required: true,
      options: ['fr', 'ar', 'en'],
      label: t('contactMessages.fields.language'),
    },
    {
      name: 'emailStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      index: true,
      label: t('contactMessages.fields.emailStatus'),
      options: EMAIL_STATUSES.map((value) => ({
        value,
        label: t(`contactMessages.statuses.${value}`),
      })),
      admin: { description: t('contactMessages.descriptions.emailStatus') },
    },
  ],
}
