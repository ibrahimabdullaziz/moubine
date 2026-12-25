import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { isDuplicate, isSlotTaken } from '@/db/sql'
import { PUBLIC_NUMBER_PATTERN } from '@/domain/booking/publicNumber'
import config from '@/payload.config'
import type { Booking, Session, Student, Teacher, User } from '@/payload-types'

import { userData } from '../helpers/userData'

/**
 * The booking and money constraints, on the real PostgreSQL database: overlapping sessions,
 * double bookings, double debits and ledger changes must be refused by the database itself,
 * including when several requests arrive at the same moment (separate connections).
 *
 * Rows made here stay: the ledger cannot be deleted, and the rows it points at cannot either.
 * The teachers are inactive, so nothing shows on the site. Run on a scratch database.
 */

const run = Date.now()
let payload: Payload
/** The owner this file made on an empty database, removed at the end (see access.test.ts). */
let createdOwner: { id: string } | undefined
let customer: User
let staff: User
let student: Student

const db = () => (payload.db as unknown as PostgresAdapter).drizzle

/** A distinct day per test run, far from real data: 2031 plus a few days per run. */
const day = new Date(Date.UTC(2031, 0, 1) + (run % 1000) * 86_400_000)
const at = (hours: number, minutes = 0) =>
  new Date(day.getTime() + (hours * 60 + minutes) * 60_000).toISOString()

async function teacher(name: string): Promise<Teacher> {
  return payload.create({
    collection: 'teachers',
    locale: 'fr',
    data: {
      name: `${name} ${run}`,
      gender: 'female',
      headline: 'Enseignante de test',
      timezone: 'Europe/Paris',
      publishedLocales: ['fr'],
      active: false,
    },
  })
}

function session(
  teacherId: string,
  from: [number, number],
  to: [number, number],
  restMinutes = 0,
  status: Session['status'] = 'scheduled',
) {
  const endsAt = at(...to)
  return payload.create({
    collection: 'sessions',
    data: {
      teacher: teacherId,
      kind: 'individual',
      status,
      startsAt: at(...from),
      endsAt,
      blockedUntil: new Date(Date.parse(endsAt) + restMinutes * 60_000).toISOString(),
    },
  })
}

function booking(sessionId: string, studentId = student.id): Promise<Booking> {
  return payload.create({
    collection: 'bookings',
    data: {
      session: sessionId,
      student: studentId,
      status: 'pending',
      source: 'web',
      whatsapp: '+33612345678',
    },
  })
}

function debit(bookingId: string) {
  return payload.create({
    collection: 'credit-ledger',
    data: { student: student.id, booking: bookingId, deltaMinutes: -60, reason: 'booking' },
  })
}

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('expected the database to refuse this write')
}

/** An error's message and its causes', where Postgres puts the constraint name. */
function errorText(error: unknown): string {
  const parts: string[] = []
  for (let current = error; current; current = (current as { cause?: unknown }).cause) {
    parts.push(String((current as { message?: unknown }).message ?? current))
  }
  return parts.join(' / ')
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  // On an empty database the first account becomes the owner: make sure it is not the customer.
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    createdOwner = await payload.create({
      collection: 'users',
      data: userData({
        email: `booking-owner-${run}@example.com`,
        password: 'booking-password-123',
        name: 'Owner',
        role: 'owner',
      }),
    })
  }
  customer = await payload.create({
    collection: 'users',
    data: userData({
      email: `booking-customer-${run}@example.com`,
      password: 'booking-password-123',
      name: 'Parent',
    }),
  })
  staff = await payload.create({
    collection: 'users',
    data: userData({
      email: `booking-staff-${run}@example.com`,
      password: 'booking-password-123',
      name: 'Staff',
      role: 'staff',
    }),
  })
  student = await payload.create({
    collection: 'students',
    data: { account: customer.id, displayName: 'Yasmine', isChild: true, birthYear: 2017 },
  })
})

afterAll(async () => {
  if (createdOwner) {
    await payload.db.deleteOne({ collection: 'users', where: { id: { equals: createdOwner.id } } })
  }
  await payload.destroy()
})

describe('constraints in the database', () => {
  it('are all there (a regenerated table would lose them)', async () => {
    const names = await db().execute(sql`
      SELECT conname AS name FROM pg_constraint
        WHERE conname IN ('sessions_time_order', 'sessions_no_teacher_overlap',
          'credit_ledger_delta_not_zero', 'credit_lots_minutes_positive',
          'orders_amount_not_negative')
      UNION ALL SELECT indexname FROM pg_indexes
        WHERE indexname IN ('bookings_one_per_student', 'student_letter_once',
          'ledger_once_per_booking_reason', 'teacher_startsAt_idx', 'student_status_idx',
          'credit_ledger_student_idx')
      UNION ALL SELECT tgname FROM pg_trigger WHERE tgname = 'credit_ledger_append_only'
      UNION ALL SELECT sequencename FROM pg_sequences WHERE sequencename = 'public_number_seq'
    `)
    expect(names.rows.map((row) => (row as { name: string }).name).sort()).toEqual(
      [
        'bookings_one_per_student',
        'credit_ledger_append_only',
        'credit_ledger_delta_not_zero',
        'credit_ledger_student_idx',
        'credit_lots_minutes_positive',
        'ledger_once_per_booking_reason',
        'orders_amount_not_negative',
        'public_number_seq',
        'sessions_no_teacher_overlap',
        'sessions_time_order',
        'student_letter_once',
        'student_status_idx',
        'teacher_startsAt_idx',
      ].sort(),
    )
  })
})

describe('sessions', () => {
  it('refuse an overlap for one teacher and accept back-to-back after the rest time', async () => {
    const amina = await teacher('Amina')
    await session(amina.id, [10, 0], [11, 0], 10)
    // Starts during the 10 minutes of rest.
    expect(isSlotTaken(await rejection(session(amina.id, [11, 5], [12, 0])))).toBe(true)
    // Starts exactly when the rest ends: the range is [start, blockedUntil).
    await expect(session(amina.id, [11, 10], [12, 10])).resolves.toBeTruthy()
    // Another teacher at the same time is free.
    const karim = await teacher('Karim')
    await expect(session(karim.id, [10, 0], [11, 0])).resolves.toBeTruthy()
  })

  it('stop holding the time once cancelled or expired', async () => {
    const salma = await teacher('Salma')
    const first = await session(salma.id, [14, 0], [15, 0])
    await payload.update({ collection: 'sessions', id: first.id, data: { status: 'cancelled' } })
    const held = await session(salma.id, [14, 0], [15, 0], 0, 'held')
    await payload.update({ collection: 'sessions', id: held.id, data: { status: 'expired' } })
    await expect(session(salma.id, [14, 0], [15, 0])).resolves.toBeTruthy()
  })

  it('give the time to exactly one of five simultaneous requests', async () => {
    const nour = await teacher('Nour')
    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => session(nour.id, [9, 0], [10, 0], 10)),
    )
    const refused = results.filter((result) => result.status === 'rejected')
    expect(results.length - refused.length).toBe(1)
    for (const result of refused) expect(isSlotTaken(result.reason)).toBe(true)
  })

  it('refuse an end before the start, in the panel and in the database', async () => {
    const lina = await teacher('Lina')
    await expect(session(lina.id, [16, 0], [15, 0])).rejects.toThrow()
    const raw = await rejection(
      db().execute(sql`
        INSERT INTO sessions (teacher_id, kind, status, starts_at, ends_at, blocked_until)
        VALUES (${lina.id}, 'individual', 'scheduled', ${at(17)}, ${at(18)}, ${at(17, 30)})
      `),
    )
    expect(errorText(raw)).toMatch(/sessions_time_order/)
  })

  it('follow the status graph', async () => {
    const hana = await teacher('Hana')
    const done = await session(hana.id, [19, 0], [20, 0])
    await payload.update({ collection: 'sessions', id: done.id, data: { status: 'completed' } })
    await expect(
      payload.update({ collection: 'sessions', id: done.id, data: { status: 'scheduled' } }),
    ).rejects.toThrow()
  })

  it('keep a teacher who has sessions from being deleted', async () => {
    const omar = await teacher('Omar')
    await session(omar.id, [21, 0], [22, 0])
    await expect(payload.delete({ collection: 'teachers', id: omar.id })).rejects.toThrow()
  })
})

describe('bookings', () => {
  it('get a readable number that never changes', async () => {
    const t = await teacher('Rania')
    const s = await session(t.id, [8, 0], [9, 0])
    const first = await booking(s.id)
    expect(first.number).toMatch(PUBLIC_NUMBER_PATTERN)
    const other = await booking((await session(t.id, [12, 0], [13, 0])).id)
    expect(other.number).not.toBe(first.number)
    const updated = await payload.update({
      collection: 'bookings',
      id: first.id,
      data: { number: 'MB-2000-000001', status: 'confirmed' },
    })
    expect(updated.number).toBe(first.number)
  })

  it('hold one live booking per student and session', async () => {
    const t = await teacher('Samir')
    const s = await session(t.id, [8, 0], [9, 0])
    const first = await booking(s.id)
    expect(isDuplicate(await rejection(booking(s.id)))).toBe(true)
    await payload.update({ collection: 'bookings', id: first.id, data: { status: 'cancelled' } })
    const again = await booking(s.id)
    expect(again.status).toBe('pending')
    const cancelled = await payload.findByID({ collection: 'bookings', id: first.id })
    expect(cancelled.cancelledAt).toBeTruthy()
  })

  it('are refused to customers and to the panel, which only reads', async () => {
    await expect(
      payload.find({ collection: 'bookings', overrideAccess: false, user: customer }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'bookings',
        overrideAccess: false,
        user: staff,
        data: {
          session: 'x',
          student: student.id,
          status: 'pending',
          source: 'admin',
          whatsapp: '+33612345678',
        },
      }),
    ).rejects.toThrow()
    const list = await payload.find({ collection: 'bookings', overrideAccess: false, user: staff })
    expect(list.totalDocs).toBeGreaterThan(0)
  })
})

describe('credit ledger', () => {
  it('refuses to debit the same booking twice, even at the same moment', async () => {
    const t = await teacher('Yusuf')
    const b = await booking((await session(t.id, [8, 0], [9, 0])).id)
    const results = await Promise.allSettled([debit(b.id), debit(b.id), debit(b.id)])
    const refused = results.filter((result) => result.status === 'rejected')
    expect(results.length - refused.length).toBe(1)
    for (const result of refused) expect(isDuplicate(result.reason)).toBe(true)
    // A refund for the same booking is another reason: allowed once.
    await payload.create({
      collection: 'credit-ledger',
      data: { student: student.id, booking: b.id, deltaMinutes: 60, reason: 'cancel_refund' },
    })
    const balance = await db().execute(
      sql`SELECT COALESCE(SUM(delta_minutes), 0)::int AS total FROM credit_ledger WHERE booking_id = ${b.id}`,
    )
    expect((balance.rows[0] as { total: number }).total).toBe(0)
  })

  it('is append-only, for Payload and for SQL', async () => {
    const line = await payload.create({
      collection: 'credit-ledger',
      data: { student: student.id, deltaMinutes: 30, reason: 'adjustment', note: `test ${run}` },
    })
    await expect(
      payload.update({ collection: 'credit-ledger', id: line.id, data: { deltaMinutes: 300 } }),
    ).rejects.toThrow()
    await expect(payload.delete({ collection: 'credit-ledger', id: line.id })).rejects.toThrow()
    const update = await rejection(
      db().execute(sql`UPDATE credit_ledger SET delta_minutes = 300 WHERE id = ${line.id}`),
    )
    expect(errorText(update)).toMatch(/append-only/)
    const remove = await rejection(
      db().execute(sql`DELETE FROM credit_ledger WHERE id = ${line.id}`),
    )
    expect(errorText(remove)).toMatch(/append-only/)
    const kept = await payload.findByID({ collection: 'credit-ledger', id: line.id })
    expect(kept.deltaMinutes).toBe(30)
  })

  it('refuses a line of zero minutes', async () => {
    await expect(
      payload.create({
        collection: 'credit-ledger',
        data: { student: student.id, deltaMinutes: 0, reason: 'adjustment' },
      }),
    ).rejects.toThrow()
  })

  it('keeps a student with credit from being deleted', async () => {
    await expect(payload.delete({ collection: 'students', id: student.id })).rejects.toThrow()
  })
})

describe('orders', () => {
  it('start awaiting payment, with a number from the same sequence', async () => {
    const order = await payload.create({
      collection: 'orders',
      data: {
        account: customer.id,
        student: student.id,
        amountCents: 12000,
        currency: 'EUR',
        status: 'awaiting_payment',
        provider: 'manual',
      },
    })
    expect(order.status).toBe('awaiting_payment')
    expect(order.number).toMatch(PUBLIC_NUMBER_PATTERN)
    await expect(
      payload.create({
        collection: 'orders',
        data: {
          account: customer.id,
          amountCents: 12000,
          currency: 'EUR',
          status: 'paid',
          provider: 'manual',
        },
      }),
    ).rejects.toThrow()
    await expect(
      payload.update({ collection: 'orders', id: order.id, data: { status: 'paid' } }),
    ).rejects.toThrow()
  })
})
