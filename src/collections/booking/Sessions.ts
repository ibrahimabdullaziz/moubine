import type { CollectionBeforeValidateHook, CollectionConfig, DateFieldValidation } from 'payload'

import { isStaff, nobody } from '@/access'
import { SESSION_STATUSES } from '@/domain/booking/status'
import { integerField } from '@/fields/number'
import { validateClockTime, validateLocalDate } from '@/fields/validators'
import { guardStatus, explainConstraintErrors } from '@/hooks/booking'
import { keepWhenReferenced } from '@/hooks/keepReferenced'
import { t, tIn } from '@/i18n/admin'

import { COHORT_STATUSES, SESSION_KINDS, WEEKDAYS } from '../options'

const DATE_TIME = { date: { pickerAppearance: 'dayAndTime' as const } }

const time = (value: unknown) =>
  value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : NaN

/** Without a rest time given, the teacher's time is blocked until the end of the session. */
const defaultBlockedUntil: CollectionBeforeValidateHook = ({ data, originalDoc }) => {
  if (data && !data.blockedUntil && !originalDoc?.blockedUntil) data.blockedUntil = data.endsAt
  return data
}

const afterStart: DateFieldValidation = (value, { req, siblingData }) => {
  const start = time((siblingData as { startsAt?: unknown }).startsAt)
  if (value && !Number.isNaN(start) && time(value) <= start)
    return tIn(req.i18n?.language, 'errors.sessionTimes')
  return true
}

const notBeforeEnd: DateFieldValidation = (value, { req, siblingData }) => {
  const end = time((siblingData as { endsAt?: unknown }).endsAt)
  if (value && !Number.isNaN(end) && time(value) < end)
    return tIn(req.i18n?.language, 'errors.sessionTimes')
  return true
}

/**
 * Time taken from a teacher's calendar, in UTC. A one-to-one lesson is a session with one
 * booking; a group lesson is a session with several. `blockedUntil` is the end plus the rest
 * time: the database refuses two sessions of one teacher whose [startsAt, blockedUntil) overlap
 * (plan 08 constraints migration). There is no lesson link: the lesson is a WhatsApp call.
 *
 * Written only by the booking functions in src/domain (plans 18–23), in one transaction with
 * their bookings and credit: the panel reads.
 */
export const Sessions: CollectionConfig = {
  slug: 'sessions',
  labels: { singular: t('sessions.singular'), plural: t('sessions.plural') },
  admin: {
    group: t('groups.bookings'),
    description: t('descriptions.writtenByBooking'),
    defaultColumns: ['startsAt', 'teacher', 'kind', 'status', 'course'],
  },
  defaultSort: '-startsAt',
  access: { read: isStaff, create: nobody, update: nobody, delete: nobody },
  indexes: [{ fields: ['teacher', 'startsAt'] }, { fields: ['status', 'holdExpiresAt'] }],
  hooks: {
    beforeValidate: [defaultBlockedUntil],
    beforeChange: [guardStatus('session')],
    afterError: [explainConstraintErrors],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'teacher',
          type: 'relationship',
          relationTo: 'teachers',
          required: true,
          label: t('fields.teacher'),
        },
        {
          name: 'kind',
          type: 'select',
          required: true,
          defaultValue: 'individual',
          label: t('fields.kind'),
          options: SESSION_KINDS.map((value) => ({
            value,
            label: t(`options.sessionKind.${value}`),
          })),
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'scheduled',
          index: true,
          label: t('fields.status'),
          options: SESSION_STATUSES.map((value) => ({
            value,
            label: t(`options.sessionStatus.${value}`),
          })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'course', type: 'relationship', relationTo: 'courses', label: t('fields.course') },
        { name: 'cohort', type: 'relationship', relationTo: 'cohorts', label: t('fields.cohort') },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startsAt',
          type: 'date',
          required: true,
          label: t('fields.startsAt'),
          admin: DATE_TIME,
        },
        {
          name: 'endsAt',
          type: 'date',
          required: true,
          label: t('fields.endsAt'),
          validate: afterStart,
          admin: DATE_TIME,
        },
        {
          name: 'blockedUntil',
          type: 'date',
          required: true,
          label: t('fields.blockedUntil'),
          validate: notBeforeEnd,
          admin: { ...DATE_TIME, description: t('descriptions.blockedUntil') },
        },
      ],
    },
    {
      name: 'holdExpiresAt',
      type: 'date',
      label: t('fields.holdExpiresAt'),
      admin: { ...DATE_TIME, description: t('descriptions.holdExpiresAt') },
    },
  ],
}

/**
 * A group course with fixed days and a limited number of seats. Its sessions are generated
 * from `schedule` in the teacher's time zone (plan 23).
 */
export const Cohorts: CollectionConfig = {
  slug: 'cohorts',
  labels: { singular: t('cohorts.singular'), plural: t('cohorts.plural') },
  admin: {
    group: t('groups.bookings'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'course', 'teacher', 'startDate', 'capacity', 'status'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  hooks: {
    beforeDelete: [
      keepWhenReferenced([{ collection: 'sessions', field: 'cohort' }], 'errors.inUse'),
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: t('fields.title') },
    {
      type: 'row',
      fields: [
        {
          name: 'course',
          type: 'relationship',
          relationTo: 'courses',
          required: true,
          label: t('fields.course'),
        },
        {
          name: 'teacher',
          type: 'relationship',
          relationTo: 'teachers',
          required: true,
          label: t('fields.teacher'),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        integerField({
          name: 'capacity',
          required: true,
          min: 1,
          max: 32,
          label: t('fields.capacity'),
          admin: { description: t('descriptions.capacity') },
        }),
        {
          name: 'startDate',
          type: 'text',
          required: true,
          label: t('fields.startDate'),
          validate: validateLocalDate,
          admin: { placeholder: '2027-02-01', description: t('descriptions.localDate') },
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'planned',
          label: t('fields.status'),
          options: COHORT_STATUSES.map((value) => ({
            value,
            label: t(`options.cohortStatus.${value}`),
          })),
        },
      ],
    },
    {
      name: 'schedule',
      type: 'array',
      label: t('fields.schedule'),
      labels: { singular: t('fields.scheduleSlot'), plural: t('fields.schedule') },
      admin: { description: t('descriptions.schedule') },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'weekday',
              type: 'select',
              required: true,
              label: t('fields.weekday'),
              options: WEEKDAYS.map((value) => ({ value, label: t(`options.weekday.${value}`) })),
            },
            {
              name: 'startTime',
              type: 'text',
              required: true,
              label: t('fields.startTime'),
              validate: validateClockTime,
              admin: { placeholder: '18:00' },
            },
            integerField({
              name: 'minutes',
              required: true,
              min: 15,
              max: 180,
              defaultValue: 60,
              label: t('fields.lessonMinutes'),
            }),
          ],
        },
      ],
    },
  ],
}
