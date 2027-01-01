import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { isStaff, nobody } from '@/access'
import { BOOKING_STATUSES } from '@/domain/booking/status'
import { validatePhone } from '@/fields/validators'
import { assignPublicNumber, explainConstraintErrors, guardStatus } from '@/hooks/booking'
import { t } from '@/i18n/admin'

import { ATTENDANCE, BOOKING_SOURCES } from '../options'

/** The moment a booking is cancelled, when the caller did not give one. */
const stampCancelledAt: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data.status === 'cancelled' && originalDoc?.status !== 'cancelled' && !data.cancelledAt) {
    data.cancelledAt = new Date().toISOString()
  }
  return data
}

/**
 * A student in a session. The database keeps one live booking per student and session
 * (`bookings_one_per_student`). `whatsapp` is the number at booking time, in E.164: the lesson
 * call goes to it, and a later change on the account leaves past bookings alone. For a child,
 * it is the responsible adult's number.
 *
 * Written only by the booking functions in src/domain: the panel reads.
 */
export const Bookings: CollectionConfig = {
  slug: 'bookings',
  labels: { singular: t('bookings.singular'), plural: t('bookings.plural') },
  admin: {
    group: t('groups.bookings'),
    useAsTitle: 'number',
    description: t('descriptions.writtenByBooking'),
    defaultColumns: ['number', 'session', 'student', 'status', 'source', 'createdAt'],
  },
  defaultSort: '-createdAt',
  access: { read: isStaff, create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['student', 'status'] }],
  hooks: {
    beforeChange: [guardStatus('booking'), assignPublicNumber, stampCancelledAt],
    afterError: [explainConstraintErrors],
  },
  fields: [
    {
      name: 'number',
      type: 'text',
      unique: true,
      label: t('fields.number'),
      admin: { readOnly: true, position: 'sidebar', description: t('descriptions.number') },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'session',
          type: 'relationship',
          relationTo: 'sessions',
          required: true,
          index: true,
          label: t('fields.session'),
        },
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          required: true,
          label: t('fields.student'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'pending',
          label: t('fields.status'),
          options: BOOKING_STATUSES.map((value) => ({
            value,
            label: t(`options.bookingStatus.${value}`),
          })),
        },
        {
          name: 'source',
          type: 'select',
          required: true,
          defaultValue: 'web',
          label: t('fields.bookingSource'),
          options: BOOKING_SOURCES.map((value) => ({
            value,
            label: t(`options.bookingSource.${value}`),
          })),
        },
        {
          name: 'attendance',
          type: 'select',
          label: t('fields.attendance'),
          options: ATTENDANCE.map((value) => ({ value, label: t(`options.attendance.${value}`) })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'whatsapp',
          type: 'text',
          required: true,
          label: t('fields.whatsapp'),
          validate: validatePhone,
          admin: { description: t('descriptions.bookingWhatsapp') },
        },
        {
          name: 'creditLot',
          type: 'relationship',
          relationTo: 'credit-lots',
          label: t('fields.creditLot'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'isTrial',
          type: 'checkbox',
          defaultValue: false,
          label: t('bookings.isTrial'),
          admin: { readOnly: true },
        },
        {
          name: 'requestKey',
          type: 'text',
          unique: true,
          label: t('bookings.requestKey'),
          admin: { readOnly: true },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'cancelledAt',
          type: 'date',
          label: t('fields.cancelledAt'),
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        { name: 'cancelReason', type: 'text', label: t('fields.cancelReason') },
      ],
    },
  ],
}
