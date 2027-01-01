import type { PayloadRequest } from 'payload'

import { isE164, isTimeZone } from '@/domain/people/contact'
import { tIn } from '@/i18n/admin'

type Validate = (
  value: string | null | undefined,
  options: { req: PayloadRequest },
) => string | true

/** Empty is allowed: make the field `required` when it must be filled. */
export const validatePhone: Validate = (value, { req }) =>
  !value || isE164(value) ? true : tIn(req.i18n?.language, 'errors.invalidPhone')

export const validateTimeZone: Validate = (value, { req }) =>
  !value || isTimeZone(value) ? true : tIn(req.i18n?.language, 'errors.invalidTimeZone')

export const validateHttpsUrl: Validate = (value, { req }) => {
  if (!value) return true
  try {
    if (new URL(value).protocol === 'https:') return true
  } catch {
    // falls through to the message
  }
  return tIn(req.i18n?.language, 'errors.invalidUrl')
}

/** A wall-clock time in the teacher's zone, 24 hours: `09:30`. */
export const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** A calendar date in the teacher's zone, without a time: `2027-03-14`. */
export const LOCAL_DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

export const validateClockTime: Validate = (value, { req }) =>
  !value || CLOCK_TIME.test(value) ? true : tIn(req.i18n?.language, 'errors.invalidClockTime')

/** An end time after the row's `startTime`; `24:00` ends the day (a range past midnight is two rows). */
export const validateEndTime = (
  value: string | null | undefined,
  { req, siblingData }: { req: PayloadRequest; siblingData?: Record<string, unknown> },
): string | true => {
  const valid = value === '24:00' ? true : validateClockTime(value, { req })
  if (valid !== true || !value) return valid
  const start = siblingData?.startTime
  if (typeof start === 'string' && CLOCK_TIME.test(start) && value <= start)
    return tIn(req.i18n?.language, 'errors.endBeforeStart')
  return true
}

export const validateLocalDate: Validate = (value, { req }) =>
  !value || (LOCAL_DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)))
    ? true
    : tIn(req.i18n?.language, 'errors.invalidLocalDate')
