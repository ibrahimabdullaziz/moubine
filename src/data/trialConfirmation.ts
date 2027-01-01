import config from '@payload-config'
import { getPayload } from 'payload'

import { isLocale, type Locale } from '@/i18n/locales'

export type TrialConfirmation = {
  number: string
  status: string
  startsAt: string
  endsAt: string
  course: string
  teacher: string
  name: string
  timeZone: string
  /** The language the student booked in: their messages and the calendar file use it. */
  locale: Locale
}

/**
 * The booking behind a confirmation link, read on the server with everything it needs to show:
 * time, course, teacher and the name given. Never returns the number or anything about other
 * people; the caller has already checked the signed token that names this booking.
 */
export async function getTrialConfirmation(
  number: string,
  locale: Locale,
): Promise<TrialConfirmation | null> {
  const payload = await getPayload({ config })
  const found = await payload.find({
    collection: 'bookings',
    where: { number: { equals: number }, isTrial: { equals: true } },
    limit: 1,
    depth: 3,
    overrideAccess: true,
  })
  const booking = found.docs[0]
  if (!booking || typeof booking.session !== 'object' || typeof booking.student !== 'object') {
    return null
  }
  const { session, student } = booking
  const account = typeof student.account === 'object' ? student.account : null
  const teacherId = typeof session.teacher === 'object' ? session.teacher.id : session.teacher
  const courseId = typeof session.course === 'object' ? session.course?.id : session.course
  const language: Locale = isLocale(account?.preferredLanguage) ? account.preferredLanguage : locale

  // The course title is translated: read it again in the language of the page.
  const [course, teacher] = await Promise.all([
    courseId
      ? payload.findByID({
          collection: 'courses',
          id: courseId,
          depth: 0,
          overrideAccess: true,
          locale: locale,
          fallbackLocale: 'fr',
        })
      : null,
    payload.findByID({ collection: 'teachers', id: teacherId, depth: 0, overrideAccess: true }),
  ])

  return {
    number,
    status: booking.status,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    course: course?.title ?? '',
    teacher: teacher.name,
    name: student.displayName,
    timeZone: account?.timezone ?? 'Europe/Paris',
    locale: language,
  }
}
