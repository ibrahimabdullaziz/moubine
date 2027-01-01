import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { PUBLIC_NUMBER_PATTERN } from '@/domain/booking/publicNumber'
import { createTrialBooking, type TrialInput, type TrialResult } from '@/domain/booking/trial'
import config from '@/payload.config'

import { userData } from '../helpers/userData'

/**
 * The trial booking on the real database: one booking per request key, one trial per number,
 * one teacher in one place, and twenty people pressing the same time at once end with one winner
 * and nineteen clean refusals.
 */

const run = Date.now()
const now = new Date('2031-01-01T08:00:00Z')
let payload: Payload
let teacherId: string
let courseId: string
let subjectId: string
let createdOwner: { id: string } | undefined

/** A distinct day per test run, far from real data. */
const day = new Date(Date.UTC(2032, 0, 1) + (run % 1000) * 86_400_000)
const at = (hours: number, minutes = 0) => new Date(day.getTime() + (hours * 60 + minutes) * 60_000)

let counter = 0
/** A fresh E.164 number per call, so tests never meet each other's guests. */
const phone = () =>
  `+3379${String(run % 100_000).padStart(5, '0')}${String(counter++).padStart(2, '0')}`
const key = () => `key-${run}-${counter++}-${Math.random().toString(36).slice(2, 10)}`

function input(overrides: Partial<TrialInput> = {}): TrialInput {
  return {
    teacherId,
    courseId,
    startsAt: at(10),
    trialMinutes: 30,
    bufferMinutes: 10,
    name: 'Sara Test',
    whatsapp: phone(),
    timeZone: 'Europe/Paris',
    locale: 'fr',
    requestKey: key(),
    consentText: 'Je suis d’accord.',
    isOffered: async () => true,
    ...overrides,
  }
}

const book = (overrides: Partial<TrialInput> = {}) =>
  createTrialBooking(payload, input(overrides), now)

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    createdOwner = await payload.create({
      collection: 'users',
      data: userData({
        email: `trial-owner-${run}@example.com`,
        password: 'trial-password-123',
        name: 'Owner',
        role: 'owner',
      }),
    })
  }
  const teacher = await payload.create({
    collection: 'teachers',
    locale: 'fr',
    data: {
      name: `Trial ${run}`,
      gender: 'female',
      headline: 'Enseignante de test',
      timezone: 'Europe/Paris',
      publishedLocales: ['fr'],
      active: false,
    },
  })
  teacherId = teacher.id
  const subject = await payload.create({
    collection: 'subjects',
    locale: 'fr',
    data: { name: `Matière trial ${run}`, publishedLocales: ['fr'] },
  })
  subjectId = subject.id
  const course = await payload.create({
    collection: 'courses',
    locale: 'fr',
    data: {
      title: `Cours trial ${run}`,
      subject: subjectId,
      audience: 'adults',
      level: 'beginner',
      format: 'individual',
      summary: 'Pour les adultes qui débutent.',
      publishedLocales: ['fr'],
      _status: 'draft',
    },
  })
  courseId = course.id
})

afterAll(async () => {
  const sessions = await payload.find({
    collection: 'sessions',
    where: { teacher: { equals: teacherId } },
    pagination: false,
    depth: 0,
  })
  const sessionIds = sessions.docs.map((doc) => doc.id)
  const users = await payload.find({
    collection: 'users',
    where: { whatsapp: { like: `+3379${String(run % 100_000).padStart(5, '0')}` } },
    pagination: false,
    depth: 0,
  })
  const userIds = users.docs.map((doc) => doc.id)
  await payload.db.deleteMany({ collection: 'bookings', where: { session: { in: sessionIds } } })
  await payload.db.deleteMany({ collection: 'sessions', where: { id: { in: sessionIds } } })
  await payload.db.deleteMany({ collection: 'students', where: { account: { in: userIds } } })
  await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: userIds } } })
  await payload.db.deleteMany({ collection: 'users', where: { id: { in: userIds } } })
  await payload.db.deleteMany({ collection: 'courses', where: { id: { equals: courseId } } })
  await payload.db.deleteMany({ collection: 'subjects', where: { id: { equals: subjectId } } })
  await payload.db.deleteMany({ collection: 'teachers', where: { id: { equals: teacherId } } })
  if (createdOwner) {
    await payload.db.deleteOne({ collection: 'users', where: { id: { equals: createdOwner.id } } })
  }
  await payload.destroy()
})

const ok = (result: TrialResult) => {
  if (!result.ok) throw new Error(`refused: ${result.reason}`)
  return result
}

describe('createTrialBooking', () => {
  it('books a trial with a name and a number: a guest, a student, a held time, a pending booking', async () => {
    const whatsapp = phone()
    const result = ok(await book({ whatsapp, startsAt: at(8), name: 'Yasmine' }))
    expect(result.number).toMatch(PUBLIC_NUMBER_PATTERN)

    const booking = await payload.findByID({
      collection: 'bookings',
      id: result.bookingId,
      depth: 3,
    })
    expect(booking).toMatchObject({ status: 'pending', source: 'web', isTrial: true, whatsapp })
    const session = booking.session as Exclude<typeof booking.session, string>
    expect(session).toMatchObject({ kind: 'trial', status: 'scheduled' })
    expect(session.startsAt).toBe(at(8).toISOString())
    expect(session.endsAt).toBe(at(8, 30).toISOString())
    // 30 minutes of lesson, then the 10 minutes of rest the institute keeps.
    expect(session.blockedUntil).toBe(at(8, 40).toISOString())

    const student = booking.student as Exclude<typeof booking.student, string>
    expect(student.displayName).toBe('Yasmine')
    const account = student.account as Exclude<typeof student.account, string>
    expect(account).toMatchObject({
      guest: true,
      whatsapp,
      role: 'customer',
      timezone: 'Europe/Paris',
    })
    expect(account.email).toMatch(/^guest-[0-9a-f]+@guest\.invalid$/)
    expect(account.consents?.whatsappConsentText).toBe('Je suis d’accord.')
    expect(account.consents?.whatsappConsentAt).toBeTruthy()
  })

  it('never lets a guest account log in', async () => {
    const whatsapp = phone()
    ok(await book({ whatsapp, startsAt: at(9) }))
    const { docs } = await payload.find({
      collection: 'users',
      where: { whatsapp: { equals: whatsapp } },
      depth: 0,
    })
    // The password is known here, so the only reason left to refuse is the guest flag.
    const password = 'le-thé-à-la-menthe-42'
    await payload.update({
      collection: 'users',
      id: docs[0]!.id,
      data: { password, _verified: true },
      overrideAccess: true,
    })
    await expect(
      payload.login({ collection: 'users', data: { email: docs[0]!.email, password } }),
    ).rejects.toThrow()
    await payload.update({
      collection: 'users',
      id: docs[0]!.id,
      data: { guest: false },
      overrideAccess: true,
    })
    const real = await payload.login({
      collection: 'users',
      data: { email: docs[0]!.email, password },
    })
    expect(real.token).toBeTruthy()
  })

  it('books once when the button is pressed twice (same request key)', async () => {
    const fixed = input({ startsAt: at(11) })
    const first = ok(await createTrialBooking(payload, fixed, now))
    const second = ok(await createTrialBooking(payload, fixed, now))
    expect(second.number).toBe(first.number)
    expect(second.repeated).toBe(true)
    const count = await payload.count({
      collection: 'bookings',
      where: { requestKey: { equals: fixed.requestKey } },
    })
    expect(count.totalDocs).toBe(1)
  })

  it('books once when the same request arrives twice at the same moment', async () => {
    const fixed = input({ startsAt: at(12) })
    const results = await Promise.all([
      createTrialBooking(payload, fixed, now),
      createTrialBooking(payload, fixed, now),
    ])
    const winners = results.filter((result) => result.ok)
    expect(winners.length).toBeGreaterThanOrEqual(1)
    expect(new Set(winners.map((result) => result.ok && result.number)).size).toBe(1)
    const count = await payload.count({
      collection: 'bookings',
      where: { requestKey: { equals: fixed.requestKey } },
    })
    expect(count.totalDocs).toBe(1)
  })

  it('gives one winner and clean refusals when twenty people take the same time', async () => {
    const startsAt = at(14)
    const results = await Promise.all(Array.from({ length: 20 }, () => book({ startsAt })))
    const winners = results.filter((result) => result.ok)
    expect(winners).toHaveLength(1)
    const losers = results.filter((result) => !result.ok)
    expect(losers).toHaveLength(19)
    expect(new Set(losers.map((result) => !result.ok && result.reason))).toEqual(
      new Set(['slot_taken']),
    )
    const sessions = await payload.count({
      collection: 'sessions',
      where: { teacher: { equals: teacherId }, startsAt: { equals: startsAt.toISOString() } },
    })
    expect(sessions.totalDocs).toBe(1)
  })

  it('refuses a time inside the rest after another lesson', async () => {
    ok(await book({ startsAt: at(16) }))
    // The first trial ends 16:30 and the teacher rests until 16:40.
    const result = await book({ startsAt: at(16, 35) })
    expect(result).toEqual({ ok: false, reason: 'slot_taken' })
    expect((await book({ startsAt: at(16, 40) })).ok).toBe(true)
  })

  it('gives one trial lesson per number', async () => {
    const whatsapp = phone()
    ok(await book({ whatsapp, startsAt: at(18) }))
    const again = await book({ whatsapp, startsAt: at(19) })
    expect(again).toEqual({ ok: false, reason: 'already_booked' })
    // The refused attempt left nothing behind: no second session for that hour.
    const sessions = await payload.count({
      collection: 'sessions',
      where: { teacher: { equals: teacherId }, startsAt: { equals: at(19).toISOString() } },
    })
    expect(sessions.totalDocs).toBe(0)
  })

  it('lets someone book again after cancelling their trial', async () => {
    const whatsapp = phone()
    const first = ok(await book({ whatsapp, startsAt: at(20) }))
    await payload.update({
      collection: 'bookings',
      id: first.bookingId,
      data: { status: 'cancelled' },
      overrideAccess: true,
    })
    expect((await book({ whatsapp, startsAt: at(21) })).ok).toBe(true)
  })

  it('refuses a number that already has a real account', async () => {
    const whatsapp = phone()
    await payload.create({
      collection: 'users',
      data: userData({
        email: `trial-real-${run}@example.com`,
        password: 'le-thé-à-la-menthe-42',
        name: 'Real',
        whatsapp,
      }),
    })
    expect(await book({ whatsapp, startsAt: at(22) })).toEqual({ ok: false, reason: 'has_account' })
    await payload.db.deleteMany({
      collection: 'users',
      where: { email: { equals: `trial-real-${run}@example.com` } },
    })
  })

  it('books nothing when the time is no longer offered', async () => {
    const whatsapp = phone()
    const result = await book({ whatsapp, startsAt: at(7), isOffered: async () => false })
    expect(result).toEqual({ ok: false, reason: 'slot_gone' })
    const guests = await payload.count({
      collection: 'users',
      where: { whatsapp: { equals: whatsapp } },
    })
    expect(guests.totalDocs).toBe(0)
  })

  it('frees a hold that ran out before checking the time', async () => {
    const holdStarts = at(5)
    await payload.create({
      collection: 'sessions',
      data: {
        teacher: teacherId,
        kind: 'individual',
        status: 'held',
        startsAt: holdStarts.toISOString(),
        endsAt: new Date(holdStarts.getTime() + 3600_000).toISOString(),
        blockedUntil: new Date(holdStarts.getTime() + 3600_000).toISOString(),
        holdExpiresAt: new Date(now.getTime() - 60_000).toISOString(),
      },
    })
    expect((await book({ startsAt: holdStarts })).ok).toBe(true)
  })
})
