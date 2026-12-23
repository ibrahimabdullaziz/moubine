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
