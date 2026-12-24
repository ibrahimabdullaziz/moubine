import type { NumberField } from 'payload'

import { tIn } from '@/i18n/admin'

/**
 * A whole number: cents, minutes, days, order. The column is `integer` too (src/db/integerColumns.ts),
 * so the database refuses a fraction even if this check is skipped.
 */
export function integerField(
  field: Omit<NumberField, 'type' | 'validate' | 'hasMany'> & { min?: number; max?: number },
): NumberField {
  return {
    ...field,
    type: 'number',
    validate: (value: number | number[] | null | undefined, { req }) => {
      if (value == null || Array.isArray(value))
        return field.required ? tIn(req.i18n?.language, 'errors.required') : true
      if (!Number.isInteger(value)) return tIn(req.i18n?.language, 'errors.notInteger')
      if (field.min !== undefined && value < field.min)
        return tIn(req.i18n?.language, 'errors.outOfRange')
      if (field.max !== undefined && value > field.max)
        return tIn(req.i18n?.language, 'errors.outOfRange')
      return true
    },
  } as NumberField
}
