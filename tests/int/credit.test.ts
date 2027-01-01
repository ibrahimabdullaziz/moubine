import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { withTransaction } from '@/db/transaction'
import {
  adjust,
  balanceOf,
  expireLots,
  grantLot,
  refundBooking,
  spend,
} from '@/domain/credit/ledger'
import config from '@/payload.config'
import type { User } from '@/payload-types'

import { userData } from '../helpers/userData'

/**
 * The minutes ledger on the real database: a balance is always the sum of its lines, a lot
 * never goes below zero, and requests for the same student wait in line. Rows made here stay
 * (the ledger cannot be deleted); the teacher is inactive. Run on a scratch database.
 */

const run = Date.now()
const now = new Date('2031-03-01T10:00:00Z')
const day = (n: number) => new Date(now.getTime() + n * 86_400_000)
let payload: Payload
let teacherId: string
/** Who makes the manual adjustments: a staff member, never the owner (ledger lines keep their author for good, and an owner that cannot be deleted breaks other test files). */
let staff: User
let createdOwner: { id: string } | undefined
let slotCounter = 0

const db = () => (payload.db as unknown as PostgresAdapter).drizzle

async function student(): Promise<string> {
  const user = await payload.create({
    collection: 'users',
    data: userData({
      email: `credit-${run}-${slotCounter++}@example.com`,
      password: 'le-thé-à-la-menthe-42',
      name: 'Credit Test',
    }),
  })
  const doc = await payload.create({
    collection: 'students',
    data: { account: user.id, displayName: 'Élève', isChild: false },
    overrideAccess: true,
  })
  return doc.id
}

/**
 * A booking in a session of its own. The session lasts one minute, so every booking gets a time
 * no other session of this run's teacher touches (the ledger counts the minutes asked for, not
 * the session's length).
 */
let bookingCounter = 0
async function booking(studentId: string, daysAhead = 5): Promise<{ id: string; startsAt: Date }> {
  const startsAt = new Date(day(daysAhead).getTime() + bookingCounter++ * 3 * 60_000)
  const session = await payload.create({
    collection: 'sessions',
    data: {
      teacher: teacherId,
      kind: 'individual',
      status: 'scheduled',
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + 60_000).toISOString(),
      blockedUntil: new Date(startsAt.getTime() + 60_000).toISOString(),
    },
    overrideAccess: true,
  })
  const doc = await payload.create({
    collection: 'bookings',
    data: {
      session: session.id,
      student: studentId,
      status: 'pending',
      source: 'web',
      whatsapp: '+33612345678',
    },
    overrideAccess: true,
  })
  return { id: doc.id, startsAt }
}

const grant = (studentId: string, minutes: number, expiresInDays: number) =>
  withTransaction(payload, (req) =>
    grantLot(req, { studentId, minutes, expiresAt: day(expiresInDays) }, now),
  )

const pay = (studentId: string, id: string, minutes: number, startsAt: Date) =>
  withTransaction(payload, (req) =>
    spend(req, { studentId, bookingId: id, minutes, sessionStartsAt: startsAt }, now),
  )

const balance = (studentId: string, at = now) =>
  withTransaction(payload, (req) => balanceOf(req, studentId, at))

/** The invariants that must hold after any sequence of operations. */
async function expectSound(studentId: string, at = now) {
  const result = await balance(studentId, at)
  const lines = await db().execute(
    sql`SELECT COALESCE(SUM(delta_minutes), 0)::int AS total FROM credit_ledger WHERE student_id = ${studentId}`,
  )
  expect(result.total).toBe(Number((lines.rows[0] as { total: number }).total))
  for (const lot of result.lots) expect(lot.remaining).toBeGreaterThanOrEqual(0)
  expect(result.total).toBe(result.lots.reduce((sum, lot) => sum + lot.remaining, 0))
  expect(result.available).toBeLessThanOrEqual(result.total)
  return result
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  // The first account of a site owns it: make sure one exists, and remove it again if it is ours.
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    createdOwner = await payload.create({
      collection: 'users',
      data: userData({
        email: `credit-owner-${run}@example.com`,
        password: 'credit-password-123',
        name: 'Owner',
        role: 'owner',
      }),
    })
  }
  staff = await payload.create({
    collection: 'users',
    data: userData({
      email: `credit-staff-${run}@example.com`,
      password: 'credit-password-123',
      name: 'Staff',
      role: 'staff',
    }),
  })
  const teacher = await payload.create({
    collection: 'teachers',
    locale: 'fr',
    data: {
      name: `Credit ${run}`,
      gender: 'female',
      headline: 'Enseignante de test',
      timezone: 'Europe/Paris',
      publishedLocales: ['fr'],
      active: false,
    },
  })
  teacherId = teacher.id
})

afterAll(async () => {
  if (createdOwner) {
    await payload.db.deleteOne({ collection: 'users', where: { id: { equals: createdOwner.id } } })
  }
  await payload.destroy()
})

describe('grantLot and spend', () => {
  it('adds a lot with its purchase line, and takes a lesson from the lot that ends first', async () => {
    const id = await student()
    const later = await grant(id, 240, 90)
    const sooner = await grant(id, 120, 30)
    expect((await balance(id)).available).toBe(360)

    const b = await booking(id)
    const paid = await pay(id, b.id, 60, b.startsAt)
    expect(paid).toEqual({ ok: true, lotId: sooner.lotId, repeated: false })
    const after = await expectSound(id)
    expect(after.available).toBe(300)
    expect(after.lots.find((lot) => lot.id === sooner.lotId)!.remaining).toBe(60)
    expect(after.lots.find((lot) => lot.id === later.lotId)!.remaining).toBe(240)

    const stored = await payload.findByID({ collection: 'bookings', id: b.id, depth: 0 })
    expect(stored.creditLot).toBe(sooner.lotId)
  })

  it('debits a booking once, however many times it is asked', async () => {
    const id = await student()
    await grant(id, 120, 30)
    const b = await booking(id)
    const first = await pay(id, b.id, 60, b.startsAt)
    const second = await pay(id, b.id, 60, b.startsAt)
    expect(second).toMatchObject({ ok: true, repeated: true, lotId: first.ok && first.lotId })
    expect((await expectSound(id)).available).toBe(60)
  })

  it('refuses with a reason and writes nothing when the minutes are not there', async () => {
    const id = await student()
    await grant(id, 30, 30)
    const b = await booking(id)
    expect(await pay(id, b.id, 60, b.startsAt)).toEqual({ ok: false, reason: 'insufficient' })

    await grant(id, 30, 40)
    expect(await pay(id, b.id, 60, b.startsAt)).toEqual({ ok: false, reason: 'needs_split' })

    // A lesson after both lots have ended.
    const far = await booking(id, 200)
    expect(await pay(id, far.id, 30, far.startsAt)).toEqual({
      ok: false,
      reason: 'expires_before_session',
    })
    expect((await expectSound(id)).available).toBe(60)
  })

  it('refuses a lot that ends before the lesson even when it has minutes', async () => {
    const id = await student()
    await grant(id, 60, 10)
    await grant(id, 60, 100)
    const b = await booking(id, 20)
    const result = await pay(id, b.id, 60, b.startsAt)
    expect(result).toMatchObject({ ok: true })
    // The long lot paid, not the short one.
    const lots = (await balance(id)).lots.sort(
      (a, z) => a.expiresAt.getTime() - z.expiresAt.getTime(),
    )
    expect(lots.map((lot) => lot.remaining)).toEqual([60, 0])
  })
})

describe('at the same moment', () => {
  it('lets one of two lessons through when the balance pays for one', async () => {
    const id = await student()
    await grant(id, 60, 30)
    const [a, b] = await Promise.all([booking(id), booking(id)])
    const results = await Promise.all([
      pay(id, a.id, 60, a.startsAt),
      pay(id, b.id, 60, b.startsAt),
    ])
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results.filter((r) => !r.ok)).toEqual([{ ok: false, reason: 'insufficient' }])
    const after = await expectSound(id)
    expect(after.total).toBe(0)
  })

  it('lets exactly as many lessons through as the balance pays for, out of twenty', async () => {
    const id = await student()
    await grant(id, 180, 30)
    const bookings = await Promise.all(Array.from({ length: 20 }, () => booking(id)))
    const results = await Promise.all(bookings.map((b) => pay(id, b.id, 60, b.startsAt)))
    expect(results.filter((r) => r.ok)).toHaveLength(3)
    expect((await expectSound(id)).total).toBe(0)
  })

  it('debits once when the same booking is paid twice at once', async () => {
    const id = await student()
    await grant(id, 120, 30)
    const b = await booking(id)
    await Promise.all([pay(id, b.id, 60, b.startsAt), pay(id, b.id, 60, b.startsAt)])
    expect((await expectSound(id)).total).toBe(60)
  })
})

describe('refundBooking', () => {
  it('returns the minutes to the lot they came from, once', async () => {
    const id = await student()
    await grant(id, 60, 30)
    const b = await booking(id)
    await pay(id, b.id, 60, b.startsAt)
    const refund = () =>
      withTransaction(payload, (req) =>
        refundBooking(req, { studentId: id, bookingId: b.id, graceDays: 14 }, now),
      )
    expect(await refund()).toMatchObject({ ok: true, minutes: 60, repeated: false, grace: false })
    expect(await refund()).toMatchObject({ ok: true, repeated: true })
    expect((await expectSound(id)).available).toBe(60)
  })

  it('does nothing for a booking that was never paid from credit', async () => {
    const id = await student()
    const b = await booking(id)
    const result = await withTransaction(payload, (req) =>
      refundBooking(req, { studentId: id, bookingId: b.id, graceDays: 14 }, now),
    )
    expect(result).toEqual({ ok: false, reason: 'no_debit' })
  })

  it('gives a 14-day lot when the original one ended', async () => {
    const id = await student()
    await grant(id, 60, 10)
    const b = await booking(id, 5)
    await pay(id, b.id, 60, b.startsAt)
    // The lot ends (nothing left in it), then the lesson is cancelled in time.
    const later = day(11)
    expect(await expireLots(payload, later, { studentId: id })).toBe(1)
    const result = await withTransaction(payload, (req) =>
      refundBooking(req, { studentId: id, bookingId: b.id, graceDays: 14 }, later),
    )
    expect(result).toMatchObject({ ok: true, minutes: 60, grace: true })
    const after = await expectSound(id, later)
    expect(after.available).toBe(60)
    const graceLot = after.lots.find((lot) => lot.remaining === 60)!
    expect(graceLot.expiresAt.toISOString()).toBe(
      new Date(later.getTime() + 14 * 86_400_000).toISOString(),
    )
  })

  it('leaves the balance exactly where it was after ten cancel and book again rounds', async () => {
    const id = await student()
    await grant(id, 240, 30)
    for (let round = 0; round < 10; round++) {
      const b = await booking(id)
      expect(await pay(id, b.id, 60, b.startsAt)).toMatchObject({ ok: true })
      expect((await balance(id)).available).toBe(180)
      await withTransaction(payload, (req) =>
        refundBooking(req, { studentId: id, bookingId: b.id, graceDays: 14 }, now),
      )
      expect((await balance(id)).available).toBe(240)
    }
    await expectSound(id)
  })
})

describe('expireLots', () => {
  it('takes what is left off the balance once, and marks the lot expired', async () => {
    const id = await student()
    const lot = await grant(id, 120, 10)
    const b = await booking(id, 5)
    await pay(id, b.id, 60, b.startsAt)
    const later = day(11)
    expect(await expireLots(payload, later, { studentId: id })).toBe(1)
    expect(await expireLots(payload, later, { studentId: id })).toBe(0)
    const after = await expectSound(id, later)
    expect(after.available).toBe(0)
    expect(after.lots.find((l) => l.id === lot.lotId)).toMatchObject({
      status: 'expired',
      remaining: 0,
    })
    const lines = await payload.find({
      collection: 'credit-ledger',
      where: { student: { equals: id }, reason: { equals: 'expiry' } },
      depth: 0,
    })
    expect(lines.docs.map((doc) => doc.deltaMinutes)).toEqual([-60])
  })

  it('ends a lot that was used up without writing an empty line', async () => {
    const id = await student()
    await grant(id, 60, 10)
    const b = await booking(id, 5)
    await pay(id, b.id, 60, b.startsAt)
    expect(await expireLots(payload, day(11), { studentId: id })).toBe(1)
    const lines = await payload.count({
      collection: 'credit-ledger',
      where: { student: { equals: id }, reason: { equals: 'expiry' } },
    })
    expect(lines.totalDocs).toBe(0)
  })
})

describe('adjust', () => {
  const actor = () => ({ id: staff.id, role: staff.role, collection: 'users' as const })

  it('needs a written reason, and never takes a lot below zero', async () => {
    const id = await student()
    const lot = await grant(id, 60, 30)
    const run_ = (input: Partial<Parameters<typeof adjust>[1]>) =>
      withTransaction(payload, (req) =>
        adjust(
          req,
          {
            studentId: id,
            minutes: -30,
            note: 'Erreur de saisie',
            actor: actor(),
            lotId: lot.lotId,
            ...input,
          },
          now,
        ),
      )
    expect(await run_({ note: ' ' })).toEqual({ ok: false, reason: 'note' })
    expect(await run_({ minutes: -90 })).toEqual({ ok: false, reason: 'too_much' })
    expect(await run_({ lotId: undefined })).toEqual({ ok: false, reason: 'lot' })
    expect(await run_({})).toMatchObject({ ok: true })
    expect((await expectSound(id)).available).toBe(30)
  })

  it('adds minutes in a new lot that ends on a given day, and writes the audit log', async () => {
    const id = await student()
    const result = await withTransaction(payload, (req) =>
      adjust(
        req,
        {
          studentId: id,
          minutes: 45,
          note: 'Geste commercial',
          actor: actor(),
          expiresAt: day(20),
        },
        now,
      ),
    )
    expect(result).toMatchObject({ ok: true })
    const after = await expectSound(id)
    expect(after.available).toBe(45)

    const audit = await payload.find({
      collection: 'audit-log',
      where: {
        action: { equals: 'credit.adjusted' },
        entityId: { equals: result.ok ? result.lineId : '' },
      },
      depth: 0,
      overrideAccess: true,
    })
    expect(audit.docs).toHaveLength(1)
    expect(audit.docs[0]).toMatchObject({ actorRole: 'staff', entity: 'credit-ledger' })
    expect(JSON.stringify(audit.docs[0]!.changes)).not.toMatch(/@|\+33/)
    const line = await payload.findByID({
      collection: 'credit-ledger',
      id: result.ok ? result.lineId : '',
      depth: 0,
    })
    expect(line).toMatchObject({ note: 'Geste commercial', reason: 'adjustment' })
  })

  it('refuses a new lot without a future end date', async () => {
    const id = await student()
    const result = await withTransaction(payload, (req) =>
      adjust(
        req,
        { studentId: id, minutes: 30, note: 'Cadeau', actor: actor(), expiresAt: day(-1) },
        now,
      ),
    )
    expect(result).toEqual({ ok: false, reason: 'date' })
  })
})

describe('the ledger under hundreds of random operations', () => {
  it('keeps the sum of the lines equal to the sum of the lots, and no lot below zero', async () => {
    // A small seeded generator: the same run every time, so a failure can be replayed.
    let seed = 20310301
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]!

    const id = await student()
    let at = now
    const open: { id: string; startsAt: Date; minutes: number }[] = []
    const refunded = new Set<string>()
    let done = 0
    const stats = { granted: 0, spent: 0, refunded: 0, adjusted: 0, expired: 0 }

    for (let step = 0; step < 300; step++) {
      const roll = random()
      if (roll < 0.2) {
        const lot = await withTransaction(payload, (req) =>
          grantLot(
            req,
            {
              studentId: id,
              minutes: pick([30, 60, 90, 120]),
              expiresAt: new Date(at.getTime() + pick([5, 15, 40]) * 86_400_000),
            },
            at,
          ),
        )
        expect(lot.lotId).toBeTruthy()
        stats.granted++
      } else if (roll < 0.6) {
        const b = await booking(
          id,
          Math.floor((at.getTime() - now.getTime()) / 86_400_000) + pick([1, 3, 10, 30]),
        )
        const minutes = pick([30, 60])
        const result = await withTransaction(payload, (req) =>
          spend(req, { studentId: id, bookingId: b.id, minutes, sessionStartsAt: b.startsAt }, at),
        )
        if (result.ok) stats.spent++
        if (result.ok) open.push({ id: b.id, startsAt: b.startsAt, minutes })
      } else if (roll < 0.8 && open.length) {
        const index = Math.floor(random() * open.length)
        const [b] = open.splice(index, 1)
        const result = await withTransaction(payload, (req) =>
          refundBooking(req, { studentId: id, bookingId: b!.id, graceDays: 14 }, at),
        )
        if (result.ok) {
          expect(result.minutes).toBe(b!.minutes)
          refunded.add(b!.id)
          stats.refunded++
        }
      } else if (roll < 0.9) {
        const current = await balance(id, at)
        const lot = current.lots.find((l) => l.remaining > 0)
        if (lot) {
          await withTransaction(payload, (req) =>
            adjust(
              req,
              {
                studentId: id,
                minutes: -Math.min(lot.remaining, 15),
                note: 'Correction',
                actor: { id: staff.id, role: staff.role, collection: 'users' },
                lotId: lot.id,
              },
              at,
            ),
          )
        }
      } else {
        at = new Date(at.getTime() + pick([1, 3, 7]) * 86_400_000)
        stats.expired += await expireLots(payload, at, { studentId: id })
      }
      done++
      if (step % 25 === 0) await expectSound(id, at)
    }
    expect(done).toBe(300)
    // The run really did all the kinds of work it is meant to check.
    expect(stats.granted).toBeGreaterThan(20)
    expect(stats.spent).toBeGreaterThan(20)
    expect(stats.refunded).toBeGreaterThan(5)
    expect(stats.expired).toBeGreaterThan(3)
    const final = await expectSound(id, at)
    // Every lot that ended has nothing left in it.
    for (const lot of final.lots.filter((l) => l.status === 'expired'))
      expect(lot.remaining).toBe(0)
  }, 240_000)
})

describe('the nightly job', () => {
  it('is registered for 03:00 UTC and runs to the end', async () => {
    const task = payload.config.jobs.tasks?.find((item) => item.slug === 'expire-credit-lots')
    expect(task?.schedule).toEqual([{ cron: '0 3 * * *', queue: 'nightly' }])

    const queued = await payload.jobs.queue({
      task: 'expire-credit-lots',
      input: {},
      queue: 'nightly',
    })
    const result = await payload.jobs.run({ queue: 'nightly' })
    // A finished job is deleted by Payload: its status is in the answer.
    expect(result.jobStatus?.[queued.id]).toMatchObject({ status: 'success' })
    expect(
      await payload.count({ collection: 'payload-jobs', where: { id: { equals: queued.id } } }),
    ).toMatchObject({ totalDocs: 0 })
  })
})
