import config from '@payload-config'
import { getPayload } from 'payload'

import { computeSlots, type Weekday } from '@/domain/booking/slots'
import type { SlotRange } from '@/domain/booking/slotRange'

import { getCourse, getTeachers } from './content'

export type PublicSlot = { startsAt: string; endsAt: string; teacher: string }

/** The booking settings that decide which times are offered. */
export async function getSlotSettings() {
  const payload = await getPayload({ config })
  const { booking } = await payload.findGlobal({ slug: 'settings', depth: 0 })
  return {
    lessonMinutes: booking?.sessionMinutes ?? 60,
    trialMinutes: booking?.trialMinutes ?? 30,
    trialEnabled: booking?.trialEnabled ?? true,
    stepMinutes: booking?.stepMinutes ?? 30,
    bufferMinutes: booking?.bufferMinutes ?? 10,
    minNoticeHours: booking?.minNoticeHours ?? 12,
    horizonDays: booking?.horizonDays ?? 30,
  }
}

/**
 * The free times for a course: every active teacher of the course's subject, each with their own
 * hours, days off and sessions. Returns times and the teacher's page slug only: nothing about
 * who booked. Read straight from the database (never cached): the final check when someone
 * books is the database's own, this list is only what the screen offers.
 */
export async function findSlots(
  range: SlotRange,
  now: Date,
  options: { trial?: boolean } = {},
): Promise<PublicSlot[] | null> {
  const course = await getCourse(range.locale, range.course)
  const subjectId = course && typeof course.subject === 'object' ? course.subject?.id : null
  if (!course || !subjectId) return null

  const { trialMinutes, trialEnabled, ...settings } = await getSlotSettings()
  if (options.trial && !trialEnabled) return []
  // A trial lesson is shorter than a lesson: its times are cut to its own length.
  if (options.trial) settings.lessonMinutes = trialMinutes
  const teachers = (await getTeachers(range.locale)).filter(
    (teacher) =>
      teacher.slug &&
      (teacher.subjects ?? []).some((s) => (typeof s === 'object' ? s.id : s) === subjectId),
  )
  if (!teachers.length) return []

  const payload = await getPayload({ config })
  const ids = teachers.map((teacher) => teacher.id)
  const [rules, exceptions, sessions] = await Promise.all([
    payload.find({
      collection: 'availability-rules',
      where: { teacher: { in: ids } },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'availability-exceptions',
      where: { teacher: { in: ids } },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'sessions',
      where: {
        teacher: { in: ids },
        status: { in: ['held', 'scheduled'] },
        blockedUntil: { greater_than: range.from.toISOString() },
        startsAt: { less_than: new Date(range.to.getTime() + 24 * 3600_000).toISOString() },
      },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const id = (value: unknown) =>
    typeof value === 'object' && value ? (value as { id: string }).id : value
  const slots: PublicSlot[] = []
  for (const teacher of teachers) {
    const mine = <T extends { teacher: unknown }>(docs: T[]) =>
      docs.filter((doc) => id(doc.teacher) === teacher.id)
    const busy = mine(sessions.docs)
      // A hold that ran out frees its time even before the worker marks it expired.
      .filter(
        (session) =>
          session.status !== 'held' ||
          !session.holdExpiresAt ||
          Date.parse(session.holdExpiresAt) > now.getTime(),
      )
      .map((session) => ({
        startsAt: new Date(session.startsAt),
        blockedUntil: new Date(session.blockedUntil ?? session.endsAt),
      }))
    const found = computeSlots({
      rules: mine(rules.docs).map((rule) => ({
        weekday: rule.weekday as Weekday,
        startTime: rule.startTime,
        endTime: rule.endTime,
        validFrom: rule.validFrom,
        validTo: rule.validTo,
      })),
      exceptions: mine(exceptions.docs).map((exception) => ({
        date: exception.date,
        type: exception.type,
        startTime: exception.startTime,
        endTime: exception.endTime,
      })),
      busy,
      teacherTimeZone: teacher.timezone,
      from: range.from,
      to: range.to,
      now,
      ...settings,
    })
    for (const slot of found) {
      slots.push({
        startsAt: slot.startsAt.toISOString(),
        endsAt: slot.endsAt.toISOString(),
        teacher: teacher.slug!,
      })
    }
  }
  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}
