import type { NumberField } from 'payload'

import { tIn } from '@/i18n/admin'

/**
 * A whole number: cents, minutes, days, order. Refuses 12.5 with a message: the `integer` column
 * behind it (src/db/integerColumns.ts) would round it silently.
 */
export function integerField({
  notZero = false,
  ...field
}: Omit<NumberField, 'type' | 'validate' | 'hasMany'> & {
  min?: number
  max?: number
  /** Refuse 0 (a ledger line that changes nothing). */
  notZero?: boolean
}): NumberField {
  return {
    ...field,
    type: 'number',
    validate: (value: number | number[] | null | undefined, { req }) => {
      if (value == null || Array.isArray(value))
        return field.required ? tIn(req.i18n?.language, 'errors.required') : true
      if (!Number.isInteger(value)) return tIn(req.i18n?.language, 'errors.notInteger')
      if (notZero && value === 0) return tIn(req.i18n?.language, 'errors.outOfRange')
      if (field.min !== undefined && value < field.min)
        return tIn(req.i18n?.language, 'errors.outOfRange')
      if (field.max !== undefined && value > field.max)
        return tIn(req.i18n?.language, 'errors.outOfRange')
      return true
    },
  } as NumberField
}
