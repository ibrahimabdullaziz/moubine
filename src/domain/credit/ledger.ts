import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'

import { writeAudit } from '@/audit/writeAudit'
import { dbFor } from '@/db/sql'
import { withTransaction } from '@/db/transaction'
import type { User } from '@/payload-types'

import { availableMinutes, isAdjustmentNote, pickLot, refundTarget, type LotState } from './lots'

/**
 * The only place that writes to the credit ledger. Every function takes the caller's `req`, so
 * the lines commit with the booking or order around them, and starts by locking the student's
 * row (`SELECT … FOR UPDATE`): two requests for the same student wait in line, so a balance is
 * never computed from numbers another request is about to change. The database still refuses a
 * line changed or deleted and a booking debited twice, whatever this code does.
 */

type Row = Record<string, unknown>

/** Waits for any other request changing this student's credit, and holds the place until commit. */
async function lockStudent(req: PayloadRequest, studentId: string): Promise<void> {
  const db = await dbFor(req)
  await db.execute(sql`SELECT id FROM students WHERE id = ${studentId} FOR UPDATE`)
}

/** Every lot of the student with what is left in it, from the ledger lines. */
async function loadLots(req: PayloadRequest, studentId: string): Promise<LotState[]> {
  const db = await dbFor(req)
  const result = await db.execute(sql`
    SELECT l.id, l.expires_at, l.status, COALESCE(SUM(c.delta_minutes), 0)::int AS remaining
      FROM credit_lots l
      LEFT JOIN credit_ledger c ON c.lot_id = l.id
     WHERE l.student_id = ${studentId}
     GROUP BY l.id`)
  return (result.rows as Row[]).map((row) => ({
    id: String(row.id),
    expiresAt: new Date(row.expires_at as string | Date),
    status: row.status as LotState['status'],
    remaining: Number(row.remaining),
  }))
}

async function line(
  req: PayloadRequest,
  data: {
    student: string
    lot?: string | null
    booking?: string | null
    deltaMinutes: number
    reason: 'purchase' | 'booking' | 'cancel_refund' | 'expiry' | 'adjustment' | 'order_refund'
    note?: string
    createdBy?: string
  },
) {
  return req.payload.create({
    collection: 'credit-ledger',
    data,
    overrideAccess: true,
    req,
  })
}

async function newLot(
  req: PayloadRequest,
  data: { student: string; order?: string | null; minutes: number; expiresAt: Date },
) {
  return req.payload.create({
    collection: 'credit-lots',
    data: {
      student: data.student,
      order: data.order ?? undefined,
      minutes: data.minutes,
      expiresAt: data.expiresAt.toISOString(),
      status: 'active',
    },
    overrideAccess: true,
    req,
  })
}

/**
 * A paid order gives the student a lot: a lot row and its purchase line. Called again for the
 * same order it does nothing and returns the lot it made the first time, so a payment
 * confirmed twice never credits twice.
 */
export async function grantLot(
  req: PayloadRequest,
  input: { studentId: string; orderId?: string; minutes: number; expiresAt: Date },
  now: Date,
): Promise<{ lotId: string; repeated: boolean }> {
  if (!Number.isInteger(input.minutes) || input.minutes <= 0)
    throw new Error('minutes must be a positive whole number')
  if (input.expiresAt.getTime() <= now.getTime()) throw new Error('a lot must end in the future')
  await lockStudent(req, input.studentId)

  if (input.orderId) {
    const existing = await req.payload.find({
      collection: 'credit-lots',
      where: { order: { equals: input.orderId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (existing.docs[0]) return { lotId: existing.docs[0].id, repeated: true }
  }
  const lot = await newLot(req, {
    student: input.studentId,
    order: input.orderId,
    minutes: input.minutes,
    expiresAt: input.expiresAt,
  })
  await line(req, {
    student: input.studentId,
    lot: lot.id,
    deltaMinutes: input.minutes,
    reason: 'purchase',
  })
  return { lotId: lot.id, repeated: false }
}

export type SpendResult =
  | { ok: true; lotId: string; repeated: boolean }
  | { ok: false; reason: 'insufficient' | 'expires_before_session' | 'needs_split' }

/**
 * Takes a lesson's minutes from the lot that ends first and remembers which lot on the booking.
 * Called again for the same booking it returns the first answer without debiting twice.
 */
export async function spend(
  req: PayloadRequest,
  input: { studentId: string; bookingId: string; minutes: number; sessionStartsAt: Date },
  now: Date,
): Promise<SpendResult> {
  if (!Number.isInteger(input.minutes) || input.minutes <= 0)
    throw new Error('minutes must be a positive whole number')
  await lockStudent(req, input.studentId)

  const done = await req.payload.find({
    collection: 'credit-ledger',
    where: { booking: { equals: input.bookingId }, reason: { equals: 'booking' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (done.docs[0]) {
    const lot = done.docs[0].lot
    return {
      ok: true,
      lotId: typeof lot === 'object' && lot ? lot.id : String(lot),
      repeated: true,
    }
  }

  const picked = pickLot(
    await loadLots(req, input.studentId),
    input.minutes,
    input.sessionStartsAt,
    now,
  )
  if (!picked.ok) return picked

  await line(req, {
    student: input.studentId,
    lot: picked.lotId,
    booking: input.bookingId,
    deltaMinutes: -input.minutes,
    reason: 'booking',
  })
  await req.payload.update({
    collection: 'bookings',
    id: input.bookingId,
    data: { creditLot: picked.lotId },
    overrideAccess: true,
    req,
  })
  return { ok: true, lotId: picked.lotId, repeated: false }
}

export type RefundResult =
  | { ok: true; minutes: number; lotId: string; repeated: boolean; grace: boolean }
  | { ok: false; reason: 'no_debit' | 'lot_refunded' }

/**
 * Gives a cancelled booking's minutes back: into its lot while the lot runs, else into a new lot
 * of `graceDays` days. One refund per booking, however many times it is asked. Whether the
 * cancellation is in time is decided by the caller (plan 22); this only moves the minutes.
 */
export async function refundBooking(
  req: PayloadRequest,
  input: { studentId: string; bookingId: string; graceDays: number },
  now: Date,
): Promise<RefundResult> {
  await lockStudent(req, input.studentId)
  const lines = await req.payload.find({
    collection: 'credit-ledger',
    where: { booking: { equals: input.bookingId } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const debit = lines.docs.find((doc) => doc.reason === 'booking')
  if (!debit) return { ok: false, reason: 'no_debit' }
  const id = (value: unknown) =>
    typeof value === 'object' && value ? (value as { id: string }).id : String(value)
  const refund = lines.docs.find((doc) => doc.reason === 'cancel_refund')
  if (refund) {
    const lotId = id(refund.lot)
    return { ok: true, minutes: refund.deltaMinutes, lotId, repeated: true, grace: false }
  }

  const minutes = -debit.deltaMinutes
  const origin = (await loadLots(req, input.studentId)).find((lot) => lot.id === id(debit.lot))
  if (!origin) return { ok: false, reason: 'lot_refunded' }
  const target = refundTarget(origin, now, input.graceDays)
  if (target.kind === 'none') return { ok: false, reason: 'lot_refunded' }

  if (target.kind === 'lot') {
    await line(req, {
      student: input.studentId,
      lot: target.lotId,
      booking: input.bookingId,
      deltaMinutes: minutes,
      reason: 'cancel_refund',
    })
    return { ok: true, minutes, lotId: target.lotId, repeated: false, grace: false }
  }
  const grace = await newLot(req, {
    student: input.studentId,
    minutes,
    expiresAt: target.expiresAt,
  })
  await line(req, {
    student: input.studentId,
    lot: grace.id,
    booking: input.bookingId,
    deltaMinutes: minutes,
    reason: 'cancel_refund',
  })
  return { ok: true, minutes, lotId: grace.id, repeated: false, grace: true }
}

export type AdjustResult =
  | { ok: true; lineId: string; lotId: string }
  | { ok: false; reason: 'note' | 'lot' | 'too_much' | 'date' }

/**
 * A correction by the team, always with a written reason, recorded in the audit log with who
 * did it. Adding minutes goes to a lot of the student or makes a new one that ends on
 * `expiresAt`; taking minutes away needs a lot with enough left, so no lot goes below zero.
 */
export async function adjust(
  req: PayloadRequest,
  input: {
    studentId: string
    minutes: number
    note: string
    actor: Pick<User, 'id' | 'role' | 'collection'>
    lotId?: string
    expiresAt?: Date
  },
  now: Date,
): Promise<AdjustResult> {
  if (!Number.isInteger(input.minutes) || input.minutes === 0)
    throw new Error('minutes must be a whole number, not zero')
  if (!isAdjustmentNote(input.note)) return { ok: false, reason: 'note' }
  await lockStudent(req, input.studentId)
  const lots = await loadLots(req, input.studentId)

  let lotId = input.lotId
  if (input.minutes < 0) {
    const lot = lots.find((candidate) => candidate.id === lotId)
    if (!lot) return { ok: false, reason: 'lot' }
    if (lot.remaining < -input.minutes) return { ok: false, reason: 'too_much' }
  } else if (lotId) {
    if (!lots.some((candidate) => candidate.id === lotId)) return { ok: false, reason: 'lot' }
  } else {
    if (!input.expiresAt || input.expiresAt.getTime() <= now.getTime())
      return { ok: false, reason: 'date' }
    // The lot's size is what it starts with: the adjustment line below is its first line.
    lotId = (
      await newLot(req, {
        student: input.studentId,
        minutes: input.minutes,
        expiresAt: input.expiresAt,
      })
    ).id
  }

  req.user = input.actor as typeof req.user
  const created = await line(req, {
    student: input.studentId,
    lot: lotId,
    deltaMinutes: input.minutes,
    reason: 'adjustment',
    note: input.note.trim(),
    createdBy: input.actor.id,
  })
  await writeAudit(req, {
    action: 'credit.adjusted',
    entity: 'credit-ledger',
    entityId: created.id,
    changes: { student: input.studentId, lot: lotId, deltaMinutes: input.minutes },
  })
  return { ok: true, lineId: created.id, lotId: lotId! }
}

/**
 * Ends the lots whose date has passed: what is left in each is taken off by an `expiry` line and
 * the lot is marked expired. One transaction per lot, so a failure on one does not hold up the
 * rest; running it twice does nothing the second time. Returns how many lots it ended.
 */
export async function expireLots(
  payload: Payload,
  now: Date,
  only: { studentId?: string } = {},
): Promise<number> {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  const due = await db.execute(sql`
    SELECT id, student_id FROM credit_lots
     WHERE status = 'active' AND expires_at <= ${now.toISOString()}
       ${only.studentId ? sql`AND student_id = ${only.studentId}` : sql``}
     ORDER BY expires_at LIMIT 500`)
  let ended = 0
  for (const row of due.rows as Row[]) {
    const studentId = String(row.student_id)
    const lotId = String(row.id)
    const changed = await withTransaction(payload, async (req) => {
      await lockStudent(req, studentId)
      const lot = (await loadLots(req, studentId)).find((candidate) => candidate.id === lotId)
      if (!lot || lot.status !== 'active') return false
      if (lot.remaining > 0) {
        await line(req, {
          student: studentId,
          lot: lotId,
          deltaMinutes: -lot.remaining,
          reason: 'expiry',
        })
      }
      await req.payload.update({
        collection: 'credit-lots',
        id: lotId,
        data: { status: 'expired' },
        overrideAccess: true,
        req,
      })
      return true
    })
    if (changed) ended++
  }
  return ended
}

export type Balance = {
  /** Minutes that can be booked today. */
  available: number
  /** Every minute in the ledger, ended lots included: always the sum of the lines. */
  total: number
  lots: LotState[]
}

/** What a student has: the lots with what is left in each, and the two totals. */
export async function balanceOf(
  req: PayloadRequest,
  studentId: string,
  now: Date,
): Promise<Balance> {
  const lots = await loadLots(req, studentId)
  const db = await dbFor(req)
  const sum = await db.execute(
    sql`SELECT COALESCE(SUM(delta_minutes), 0)::int AS total FROM credit_ledger WHERE student_id = ${studentId}`,
  )
  return {
    available: availableMinutes(lots, now),
    total: Number((sum.rows[0] as Row).total),
    lots,
  }
}

export type ReverseResult =
  { ok: true; minutes: number; repeated: boolean } | { ok: false; reason: 'no_lot' }

/**
 * Takes back what is left of a lot whose order was refunded in money: an `order_refund` line for
 * the minutes still unspent, and the lot marked `refunded`. Minutes already used for lessons stay
 * used. Called again it does nothing.
 */
export async function reverseLot(
  req: PayloadRequest,
  input: { studentId: string; orderId: string; actorId?: string },
): Promise<ReverseResult> {
  await lockStudent(req, input.studentId)
  const found = await req.payload.find({
    collection: 'credit-lots',
    where: { order: { equals: input.orderId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const lot = found.docs[0]
  if (!lot) return { ok: false, reason: 'no_lot' }
  if (lot.status === 'refunded') return { ok: true, minutes: 0, repeated: true }

  const state = (await loadLots(req, input.studentId)).find((candidate) => candidate.id === lot.id)
  const left = Math.max(0, state?.remaining ?? 0)
  if (left > 0) {
    await line(req, {
      student: input.studentId,
      lot: lot.id,
      deltaMinutes: -left,
      reason: 'order_refund',
      createdBy: input.actorId,
    })
  }
  await req.payload.update({
    collection: 'credit-lots',
    id: lot.id,
    data: { status: 'refunded' },
    overrideAccess: true,
    req,
  })
  return { ok: true, minutes: left, repeated: false }
}
