import { sql } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'

import { writeAudit } from '@/audit/writeAudit'
import { dbFor, nextPublicSequence } from '@/db/sql'
import { withTransaction } from '@/db/transaction'
import { grantLot, reverseLot } from '@/domain/credit/ledger'
import {
  familyDiscountCents,
  priceWithDiscounts,
  type FamilyDiscount,
} from '@/domain/content/pricing'
import type { Order } from '@/payload-types'

const DAY = 24 * 60 * 60 * 1000
/** An order nobody paid is cancelled after this many days (plan 21). */
export const ORDER_EXPIRES_AFTER_DAYS = 5

type Actor = { id: string; role?: string | null; collection?: string }

const id = (value: unknown): string =>
  typeof value === 'object' && value ? (value as { id: string }).id : String(value)

/** Locks the order row so two confirmations, or a confirmation and a cancel, take turns. */
async function lockOrder(req: PayloadRequest, orderId: string): Promise<Order | null> {
  const db = await dbFor(req)
  await db.execute(sql`SELECT id FROM orders WHERE id = ${orderId} FOR UPDATE`)
  const doc = await req.payload.findByID({
    collection: 'orders',
    id: orderId,
    depth: 0,
    overrideAccess: true,
    req,
    disableErrors: true,
  })
  return doc ?? null
}

export type CreateOrderResult =
  { ok: true; orderId: string; number: string } | { ok: false; reason: 'package' | 'student' }

/**
 * Makes an order for a package. What is sold is copied onto the order (name, minutes, validity,
 * price and discount), so a later change to the package never touches it. The family discount
 * applies when the account has enough active students; a code is not applied here yet.
 * A package still holding placeholder content, or without a price, cannot be bought.
 */
export async function createOrder(
  req: PayloadRequest,
  input: {
    accountId: string
    studentId: string
    packageId: string
    family: FamilyDiscount
  },
): Promise<CreateOrderResult> {
  const { payload } = req
  const pack = await payload.findByID({
    collection: 'packages',
    id: input.packageId,
    depth: 0,
    overrideAccess: true,
    req,
    disableErrors: true,
  })
  if (!pack || !pack.active || pack.isPlaceholder || !pack.priceCents)
    return { ok: false, reason: 'package' }

  const students = await payload.find({
    collection: 'students',
    where: { account: { equals: input.accountId }, archived: { not_equals: true } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (!students.docs.some((student) => student.id === input.studentId))
    return { ok: false, reason: 'student' }

  const price = priceWithDiscounts(pack.priceCents, {
    familyCents: familyDiscountCents(pack.priceCents, input.family, students.docs.length),
  })
  const order = await payload.create({
    collection: 'orders',
    data: {
      account: input.accountId,
      student: input.studentId,
      package: pack.id,
      packageName: pack.name,
      minutes: pack.minutes,
      validityDays: pack.validityDays,
      listPriceCents: price.originalCents,
      discountCents: price.discountCents,
      amountCents: price.finalCents,
      currency: pack.currency,
      status: 'awaiting_payment',
      provider: 'manual',
    },
    overrideAccess: true,
    req,
  })
  return { ok: true, orderId: order.id, number: order.number! }
}

export type StepResult =
  { ok: true; repeated: boolean } | { ok: false; reason: 'not_found' | 'status' }

/** The team saw the receipt on WhatsApp: the order goes to review, with the time and who saw it. */
export async function markProofReceived(
  req: PayloadRequest,
  input: { orderId: string; actor: Actor },
  now: Date,
): Promise<StepResult> {
  const order = await lockOrder(req, input.orderId)
  if (!order) return { ok: false, reason: 'not_found' }
  if (order.status === 'under_review') return { ok: true, repeated: true }
  if (order.status !== 'awaiting_payment') return { ok: false, reason: 'status' }
  await req.payload.update({
    collection: 'orders',
    id: order.id,
    data: {
      status: 'under_review',
      proofReceivedAt: now.toISOString(),
      proofReceivedBy: input.actor.id,
    },
    overrideAccess: true,
    req,
  })
  return { ok: true, repeated: false }
}

export type PaidResult =
  | { ok: true; repeated: boolean; lotId: string; receiptNumber: string }
  | { ok: false; reason: 'not_found' | 'status' | 'no_student' | 'no_snapshot' }

/**
 * The one way an order becomes paid, whichever way the money came (plan 21): it adds the lot
 * (valid for the package's days from today), gives the order a receipt number and records who
 * confirmed and the reference on the bank statement. Called again for an order already paid it
 * does nothing and returns the same lot and receipt, so a payment confirmed twice, or a webhook
 * delivered twice, never credits twice.
 */
export async function markOrderPaid(
  req: PayloadRequest,
  input: { orderId: string; actor?: Actor; transactionRef?: string },
  now: Date,
): Promise<PaidResult> {
  const order = await lockOrder(req, input.orderId)
  if (!order) return { ok: false, reason: 'not_found' }

  if (order.status === 'paid') {
    const lots = await req.payload.find({
      collection: 'credit-lots',
      where: { order: { equals: order.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    return {
      ok: true,
      repeated: true,
      lotId: lots.docs[0]?.id ?? '',
      receiptNumber: order.receiptNumber ?? '',
    }
  }
  if (order.status !== 'awaiting_payment' && order.status !== 'under_review') {
    return { ok: false, reason: 'status' }
  }
  if (!order.student) return { ok: false, reason: 'no_student' }
  if (!order.minutes || !order.validityDays) return { ok: false, reason: 'no_snapshot' }

  // The order graph goes through review; a confirmation that skipped "receipt received" passes it.
  if (order.status === 'awaiting_payment') {
    await req.payload.update({
      collection: 'orders',
      id: order.id,
      data: { status: 'under_review' },
      overrideAccess: true,
      req,
    })
  }
  const lot = await grantLot(
    req,
    {
      studentId: id(order.student),
      orderId: order.id,
      minutes: order.minutes,
      expiresAt: new Date(now.getTime() + order.validityDays * DAY),
    },
    now,
  )
  const receiptNumber = `R-${now.getUTCFullYear()}-${String(await nextPublicSequence(req)).padStart(6, '0')}`
  await req.payload.update({
    collection: 'orders',
    id: order.id,
    data: {
      status: 'paid',
      paidAt: now.toISOString(),
      confirmedBy: input.actor?.id,
      transactionRef: input.transactionRef?.trim() || undefined,
      receiptNumber,
    },
    overrideAccess: true,
    req,
  })
  if (input.actor) req.user = input.actor as typeof req.user
  await writeAudit(req, {
    action: 'order.paid',
    entity: 'orders',
    entityId: order.id,
    changes: { amountCents: order.amountCents, minutes: order.minutes, receiptNumber },
  })
  return { ok: true, repeated: false, lotId: lot.lotId, receiptNumber }
}

/** Cancels an order nobody paid. Asked again it does nothing. */
export async function cancelOrder(
  req: PayloadRequest,
  input: { orderId: string },
  now: Date,
): Promise<StepResult> {
  const order = await lockOrder(req, input.orderId)
  if (!order) return { ok: false, reason: 'not_found' }
  if (order.status === 'cancelled') return { ok: true, repeated: true }
  if (order.status !== 'awaiting_payment' && order.status !== 'under_review') {
    return { ok: false, reason: 'status' }
  }
  await req.payload.update({
    collection: 'orders',
    id: order.id,
    data: { status: 'cancelled', cancelledAt: now.toISOString() },
    overrideAccess: true,
    req,
  })
  return { ok: true, repeated: false }
}

export type RefundResult =
  | { ok: true; repeated: boolean; minutesTaken: number }
  | { ok: false; reason: 'not_found' | 'status' | 'amount' | 'note' }

/**
 * A manual refund: the team sent the money back by bank transfer and records it here with the
 * amount and the reason. The minutes still unspent are taken off (lessons already taken stay
 * taken), the lot is closed and the order becomes `refunded`.
 */
export async function refundOrder(
  req: PayloadRequest,
  input: { orderId: string; amountCents: number; reason: string; actor: Actor },
  now: Date,
): Promise<RefundResult> {
  if (input.reason.trim().length < 3) return { ok: false, reason: 'note' }
  const order = await lockOrder(req, input.orderId)
  if (!order) return { ok: false, reason: 'not_found' }
  if (order.status === 'refunded') return { ok: true, repeated: true, minutesTaken: 0 }
  if (order.status !== 'paid' || !order.student) return { ok: false, reason: 'status' }
  if (
    !Number.isInteger(input.amountCents) ||
    input.amountCents < 1 ||
    input.amountCents > order.amountCents
  ) {
    return { ok: false, reason: 'amount' }
  }

  const reversed = await reverseLot(req, {
    studentId: id(order.student),
    orderId: order.id,
    actorId: input.actor.id,
  })
  await req.payload.update({
    collection: 'orders',
    id: order.id,
    data: {
      status: 'refunded',
      refundedAt: now.toISOString(),
      refundedCents: input.amountCents,
      refundReason: input.reason.trim(),
    },
    overrideAccess: true,
    req,
  })
  req.user = input.actor as typeof req.user
  await writeAudit(req, {
    action: 'order.refunded',
    entity: 'orders',
    entityId: order.id,
    changes: { refundedCents: input.amountCents },
  })
  return { ok: true, repeated: false, minutesTaken: reversed.ok ? reversed.minutes : 0 }
}

/**
 * Cancels orders still waiting for a payment after `ORDER_EXPIRES_AFTER_DAYS` days. One
 * transaction per order; running it twice does nothing new. Returns how many it cancelled.
 */
export async function expireStaleOrders(payload: Payload, now: Date): Promise<number> {
  const limit = new Date(now.getTime() - ORDER_EXPIRES_AFTER_DAYS * DAY).toISOString()
  const stale = await payload.find({
    collection: 'orders',
    where: { status: { equals: 'awaiting_payment' }, createdAt: { less_than: limit } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  let cancelled = 0
  for (const order of stale.docs) {
    const result = await withTransaction(payload, (req) =>
      cancelOrder(req, { orderId: order.id }, now),
    )
    if (result.ok && !result.repeated) cancelled++
  }
  return cancelled
}
