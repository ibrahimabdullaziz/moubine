import type { CollectionConfig } from 'payload'

import { isOwner, isStaff, isStaffField } from '@/access'
import { integerField } from '@/fields/number'
import { keepWhenReferenced } from '@/hooks/keepReferenced'
import { t } from '@/i18n/admin'

import { GENDER_PREFERENCES, LETTER_PROGRESS, LEVELS } from '../options'

/**
 * A learner. One account (a parent) can hold several students (their children). For a child,
 * only the call name and birth year are kept: no photo, no school, no full name.
 * Customers read and write their students through server functions (plan 17), never the API.
 */
export const Students: CollectionConfig = {
  slug: 'students',
  labels: { singular: t('students.singular'), plural: t('students.plural') },
  admin: {
    group: t('groups.people'),
    useAsTitle: 'displayName',
    defaultColumns: ['displayName', 'account', 'isChild', 'level'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isOwner },
  hooks: {
    // A student with lessons, orders or credit stays: their history and balance hang off it.
    beforeDelete: [
      keepWhenReferenced(
        [
          'bookings',
          'orders',
          'credit-lots',
          'credit-ledger',
          'session-notes',
          'student-letters',
          'message-log',
        ].map((collection) => ({ collection, field: 'student' })),
        'errors.inUse',
      ),
    ],
  },
  fields: [
    {
      name: 'account',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      label: t('fields.account'),
      admin: { description: t('descriptions.studentAccount') },
    },
    {
      name: 'displayName',
      type: 'text',
      required: true,
      label: t('fields.displayName'),
      admin: { description: t('descriptions.displayName') },
    },
    {
      type: 'row',
      fields: [
        { name: 'isChild', type: 'checkbox', defaultValue: false, label: t('fields.isChild') },
        integerField({
          name: 'birthYear',
          min: 1920,
          max: 2100,
          label: t('fields.birthYear'),
          admin: { condition: (_, sibling) => Boolean(sibling?.isChild) },
        }),
        {
          name: 'level',
          type: 'select',
          label: t('fields.level'),
          options: LEVELS.map((value) => ({ value, label: t(`options.level.${value}`) })),
        },
        {
          name: 'teacherGenderPreference',
          type: 'select',
          defaultValue: 'none',
          label: t('fields.teacherGenderPreference'),
          options: GENDER_PREFERENCES.map((value) => ({
            value,
            label: t(`options.genderPreference.${value}`),
          })),
        },
      ],
    },
    {
      name: 'guardianConfirmedAt',
      type: 'date',
      label: t('students.guardianConfirmedAt'),
      access: { create: () => false, update: () => false },
      admin: { readOnly: true, condition: (_, sibling) => Boolean(sibling?.isChild) },
    },
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: t('fields.archived'),
    },
    {
      name: 'notes',
      type: 'textarea',
      label: t('fields.notes'),
      access: { read: isStaffField },
      admin: { description: t('descriptions.studentNotes') },
    },
  ],
}

/** A letter a student is learning or has mastered. One row per student and letter (unique). */
export const StudentLetters: CollectionConfig = {
  slug: 'student-letters',
  labels: { singular: t('studentLetters.singular'), plural: t('studentLetters.plural') },
  admin: {
    group: t('groups.people'),
    defaultColumns: ['student', 'letter', 'status', 'masteredAt'],
  },
  access: { read: isStaff, create: isStaff, update: isStaff, delete: isStaff },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'student',
          type: 'relationship',
          relationTo: 'students',
          required: true,
          index: true,
          label: t('fields.student'),
        },
        {
          name: 'letter',
          type: 'relationship',
          relationTo: 'letters',
          required: true,
          label: t('fields.letter'),
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'learning',
          label: t('fields.status'),
          options: LETTER_PROGRESS.map((value) => ({
            value,
            label: t(`options.letterProgress.${value}`),
          })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'masteredAt',
          type: 'date',
          label: t('fields.masteredAt'),
          admin: { date: { pickerAppearance: 'dayOnly' } },
        },
        {
          name: 'markedBy',
          type: 'relationship',
          relationTo: 'users',
          label: t('fields.markedBy'),
        },
      ],
    },
  ],
}
