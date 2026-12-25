import type { CollectionConfig } from 'payload'

import { isStaff, isStaffField, nobody } from '@/access'
import { t } from '@/i18n/admin'

import { MESSAGE_CHANNELS, MESSAGE_STATUSES } from '../options'

const DATE_TIME = { date: { pickerAppearance: 'dayAndTime' as const } }

/**
 * What a lesson covered, for one student: the parent sees it, except `privateNote`, which stays
 * between the teacher and the team. One note per student and session.
 */
export const SessionNotes: CollectionConfig = {
  slug: 'session-notes',
  labels: { singular: t('sessionNotes.singular'), plural: t('sessionNotes.plural') },
  admin: {
    group: t('groups.people'),
    defaultColumns: ['session', 'student', 'covered', 'updatedAt'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  indexes: [{ fields: ['session', 'student'], unique: true }],
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'session',
          type: 'relationship',
          relationTo: 'sessions',
          required: true,
          label: t('fields.session'),
        },
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          required: true,
          index: true,
          label: t('fields.student'),
        },
      ],
    },
    { name: 'covered', type: 'textarea', label: t('fields.covered') },
    { name: 'homework', type: 'textarea', label: t('fields.homework') },
    { name: 'nextGoal', type: 'text', label: t('fields.nextGoal') },
    {
      name: 'privateNote',
      type: 'textarea',
      label: t('fields.privateNote'),
      access: { read: isStaffField, update: isStaffField, create: isStaffField },
      admin: { description: t('descriptions.privateNote') },
    },
  ],
}

/**
 * Messages due or opened for a booking or an order. `wa.me` only opens a chat with the text
 * typed: "opened" or "marked sent" is all we can know, never "delivered". The text itself is not
 * kept here, only which template.
 */
export const MessageLog: CollectionConfig = {
  slug: 'message-log',
  labels: { singular: t('messageLog.singular'), plural: t('messageLog.plural') },
  admin: {
    group: t('groups.bookings'),
    description: t('descriptions.writtenByBooking'),
    defaultColumns: ['dueAt', 'template', 'channel', 'status', 'booking', 'order'],
  },
  defaultSort: 'dueAt',
  access: { read: isStaff, create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['status', 'dueAt'] }],
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'booking',
          type: 'relationship',
          relationTo: 'bookings',
          label: t('fields.booking'),
        },
        { name: 'order', type: 'relationship', relationTo: 'orders', label: t('fields.order') },
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          label: t('fields.student'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'template', type: 'text', required: true, label: t('fields.template') },
        {
          name: 'channel',
          type: 'select',
          required: true,
          defaultValue: 'whatsapp',
          label: t('fields.channel'),
          options: MESSAGE_CHANNELS.map((value) => ({
            value,
            label: t(`options.channel.${value}`),
          })),
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'due',
          label: t('fields.status'),
          options: MESSAGE_STATUSES.map((value) => ({
            value,
            label: t(`options.messageStatus.${value}`),
          })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'dueAt', type: 'date', label: t('fields.dueAt'), admin: DATE_TIME },
        { name: 'openedAt', type: 'date', label: t('fields.openedAt'), admin: DATE_TIME },
        {
          name: 'openedBy',
          type: 'relationship',
          relationTo: 'users',
          label: t('fields.openedBy'),
        },
      ],
    },
  ],
}
