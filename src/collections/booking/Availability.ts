import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { isStaff } from '@/access'
import { placeholderField } from '@/fields/placeholder'
import { validateClockTime, validateEndTime, validateLocalDate } from '@/fields/validators'
import { t, tIn } from '@/i18n/admin'

import { EXCEPTION_TYPES, WEEKDAYS } from '../options'

/**
 * A teacher's weekly hours, in the teacher's own time zone (`teachers.timezone`): "Monday
 * 17:00–20:00". Times stay wall-clock here; the engine (plan 18) turns them into UTC per date,
 * so summer time moves nothing for the teacher.
 */
export const AvailabilityRules: CollectionConfig = {
  slug: 'availability-rules',
  labels: { singular: t('availabilityRules.singular'), plural: t('availabilityRules.plural') },
  admin: {
    group: t('groups.bookings'),
    description: t('availabilityRules.description'),
    defaultColumns: ['teacher', 'weekday', 'startTime', 'endTime', 'validFrom', 'validTo'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  indexes: [{ fields: ['teacher', 'weekday'] }],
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
          name: 'weekday',
          type: 'select',
          required: true,
          label: t('fields.weekday'),
          options: WEEKDAYS.map((value) => ({ value, label: t(`options.weekday.${value}`) })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startTime',
          type: 'text',
          required: true,
          label: t('fields.startTime'),
          validate: validateClockTime,
          admin: { placeholder: '17:00' },
        },
        {
          name: 'endTime',
          type: 'text',
          required: true,
          label: t('fields.endTime'),
          validate: validateEndTime,
          admin: { placeholder: '20:00' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'validFrom',
          type: 'text',
          label: t('fields.validFrom'),
          validate: validateLocalDate,
          admin: { placeholder: '2027-01-04', description: t('descriptions.localDate') },
        },
        {
          name: 'validTo',
          type: 'text',
          label: t('fields.validTo'),
          validate: validateLocalDate,
          admin: { placeholder: '2027-06-30', description: t('descriptions.localDate') },
        },
      ],
    },
    placeholderField(),
  ],
}

/** Extra hours need a range; a day off without one covers the whole day. */
const needsTimes = (sibling: unknown) =>
  (sibling as { type?: string } | undefined)?.type === 'extra'

const exceptionStart: TextFieldSingleValidation = (value, { req, siblingData }) =>
  needsTimes(siblingData) && !value
    ? tIn(req.i18n?.language, 'errors.required')
    : validateClockTime(value, { req })

const exceptionEnd: TextFieldSingleValidation = (value, { req, siblingData }) =>
  needsTimes(siblingData) && !value
    ? tIn(req.i18n?.language, 'errors.required')
    : validateEndTime(value, { req, siblingData: siblingData as Record<string, unknown> })

/** A day off, or extra hours on a given date, in the teacher's time zone. */
export const AvailabilityExceptions: CollectionConfig = {
  slug: 'availability-exceptions',
  labels: {
    singular: t('availabilityExceptions.singular'),
    plural: t('availabilityExceptions.plural'),
  },
  admin: {
    group: t('groups.bookings'),
    defaultColumns: ['teacher', 'date', 'type', 'startTime', 'endTime', 'reason'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  indexes: [{ fields: ['teacher', 'date'] }],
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
          name: 'date',
          type: 'text',
          required: true,
          label: t('fields.date'),
          validate: validateLocalDate,
          admin: { placeholder: '2027-03-14', description: t('descriptions.localDate') },
        },
        {
          name: 'type',
          type: 'select',
          required: true,
          defaultValue: 'off',
          label: t('fields.exceptionType'),
          options: EXCEPTION_TYPES.map((value) => ({
            value,
            label: t(`options.exceptionType.${value}`),
          })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'startTime',
          type: 'text',
          label: t('fields.startTime'),
          validate: exceptionStart,
          admin: { description: t('descriptions.exceptionTimes') },
        },
        {
          name: 'endTime',
          type: 'text',
          label: t('fields.endTime'),
          validate: exceptionEnd,
        },
      ],
    },
    { name: 'reason', type: 'text', label: t('fields.reason') },
  ],
}
