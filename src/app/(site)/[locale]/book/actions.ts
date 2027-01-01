'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { getPayload } from 'payload'

import { getCourse, getTeachers } from '@/data/content'
import { findSlots, getSlotSettings } from '@/data/slots'
import { verifyTurnstile } from '@/data/turnstile'
import { makeConfirmToken } from '@/domain/booking/confirmToken'
import { createTrialBooking } from '@/domain/booking/trial'
import { parseTrialRequest } from '@/domain/booking/trialForm'
import { isHoneypotFilled } from '@/domain/content/contact'
import { createLimiter } from '@/domain/people/account'
import { env } from '@/env'
import { redirect } from '@/i18n/navigation'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

import ar from '../../../../../messages/ar.json'
import en from '../../../../../messages/en.json'
import fr from '../../../../../messages/fr.json'

const HOUR = 60 * 60 * 1000

export type BookingState = {
  status: 'idle' | 'error'
  /** Fields to fix, each with the key of its message. */
  fields?: Record<string, string>
  /** A problem with the whole form: the key of its message. */
  problem?: string
  /** What was typed, so a mistake does not erase it. */
  values?: Record<string, string>
}

/** Six bookings an hour from one address: enough for a family, too few for a script. */
const bookLimit = createLimiter(6, HOUR)

const localeOf = (raw: unknown): Locale => (isLocale(raw) ? raw : DEFAULT_LOCALE)

async function clientKey(): Promise<string> {
  const forwarded = (await headers()).get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'local'
}

/**
 * Books a trial lesson for a visitor with no account. Order of checks: the hidden field, the form,
 * the hourly limit, Turnstile, then the time itself (still offered for this course and teacher)
 * and the database, which has the last word. On success the visitor goes to the confirmation page
 * with a signed link; nothing else about the booking travels in the address.
 */
export async function bookTrial(
  _previous: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const raw = Object.fromEntries(formData)
  const locale = localeOf(raw.locale)
  const values = {
    name: String(raw.name ?? ''),
    whatsapp: String(raw.whatsapp ?? ''),
    slot: String(raw.slot ?? ''),
  }
  if (isHoneypotFilled(raw.website)) return { status: 'idle' }

  const parsed = parseTrialRequest(raw)
  if (!parsed.ok) return { status: 'error', fields: parsed.errors, values }
  if (!bookLimit.allow(await clientKey(), Date.now())) {
    return { status: 'error', problem: 'rate', values }
  }
  if (!(await verifyTurnstile(raw['cf-turnstile-response']))) {
    return { status: 'error', problem: 'captcha', values }
  }

  const request = parsed.value
  const texts = { fr: fr.Booking, ar: ar.Booking, en: en.Booking }[locale]
  const now = new Date()
  let number: string
  try {
    const [course, teachers, settings] = await Promise.all([
      getCourse(locale, request.course),
      getTeachers(locale),
      getSlotSettings(),
    ])
    const teacher = teachers.find((candidate) => candidate.slug === request.teacher)
    if (!course || !teacher || !settings.trialEnabled) {
      return { status: 'error', fields: { slot: 'slot_gone' }, values }
    }

    const payload = await getPayload({ config })
    const result = await createTrialBooking(
      payload,
      {
        teacherId: teacher.id,
        courseId: course.id,
        startsAt: request.slot,
        trialMinutes: settings.trialMinutes,
        bufferMinutes: settings.bufferMinutes,
        name: request.name,
        whatsapp: request.whatsapp,
        timeZone: request.timeZone,
        locale,
        requestKey: request.requestKey,
        consentText: texts.form.consent,
        isOffered: async () => {
          const around = 60 * 60 * 1000
          const slots = await findSlots(
            {
              course: request.course,
              locale,
              from: new Date(Math.max(now.getTime(), request.slot.getTime() - around)),
              to: new Date(request.slot.getTime() + around),
            },
            now,
            { trial: true },
          )
          return (slots ?? []).some(
            (slot) =>
              slot.teacher === request.teacher &&
              Date.parse(slot.startsAt) === request.slot.getTime(),
          )
        },
      },
      now,
    )
    if (!result.ok) {
      const key =
        result.reason === 'slot_taken' || result.reason === 'slot_gone' ? 'slot' : 'problem'
      return key === 'slot'
        ? { status: 'error', fields: { slot: result.reason }, values }
        : { status: 'error', problem: result.reason, values }
    }
    number = result.number
  } catch (error) {
    unstable_rethrow(error)
    // Never the name, the number or the error text: they hold what the visitor typed.
    console.error('trial booking failed', error instanceof Error ? error.name : 'unknown')
    return { status: 'error', problem: 'generic', values }
  }

  const token = makeConfirmToken(number, env.PAYLOAD_SECRET, now)
  redirect({ href: { pathname: '/book/confirm', query: { token } }, locale })
  return { status: 'idle' }
}
