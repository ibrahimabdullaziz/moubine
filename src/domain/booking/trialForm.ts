import { z } from 'zod'

import { isE164, isTimeZone, normalizePhone } from '@/domain/people/contact'

export type TrialErrors = Partial<
  Record<'name' | 'whatsapp' | 'slot' | 'consent' | 'course', string>
>

export type TrialRequest = {
  course: string
  teacher: string
  /** The chosen start, UTC ISO 8601. */
  slot: Date
  name: string
  /** E.164. */
  whatsapp: string
  timeZone: string
  requestKey: string
}

const text = (raw: Record<string, unknown>, key: string) =>
  typeof raw[key] === 'string' ? (raw[key] as string) : ''

const KEY = /^[A-Za-z0-9-]{16,64}$/

/**
 * The trial-lesson form as the server reads it. The screen only helps: a start time is a
 * real instant, the number is E.164, the agreement is ticked, and the key that makes a double
 * press book once is present. A time zone nobody knows falls back to Paris, where most
 * visitors are, instead of refusing the booking.
 */
export function parseTrialRequest(
  raw: Record<string, unknown>,
): { ok: true; value: TrialRequest } | { ok: false; errors: TrialErrors } {
  const errors: TrialErrors = {}
  const name = text(raw, 'name').trim()
  const whatsapp = normalizePhone(text(raw, 'whatsapp'))
  const course = text(raw, 'course').trim()
  const teacher = text(raw, 'teacher').trim()
  const requestKey = text(raw, 'requestKey')
  const slotText = text(raw, 'slot')
  const slot = z.iso.datetime({ offset: true }).safeParse(slotText).success
    ? new Date(slotText)
    : null
  const zone = text(raw, 'timeZone')

  if (!name || name.length > 120) errors.name = 'name'
  if (!isE164(whatsapp)) errors.whatsapp = 'whatsapp'
  if (!slot || !teacher) errors.slot = 'slot'
  if (!course || !KEY.test(requestKey)) errors.course = 'course'
  if (raw.consent !== 'on') errors.consent = 'consent'
  if (Object.keys(errors).length || !slot) return { ok: false, errors }

  return {
    ok: true,
    value: {
      course,
      teacher,
      slot,
      name,
      whatsapp,
      timeZone: isTimeZone(zone) ? zone : 'Europe/Paris',
      requestKey,
    },
  }
}
