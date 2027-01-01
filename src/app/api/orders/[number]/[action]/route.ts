import config from '@payload-config'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { isStaffUser } from '@/access'
import { withTransaction } from '@/db/transaction'
import { cancelOrder, markOrderPaid, markProofReceived, refundOrder } from '@/domain/orders/orders'
import { env } from '@/env'

const REASONS: Record<string, number> = {
  not_found: 404,
  status: 409,
  no_student: 409,
  no_snapshot: 409,
  amount: 400,
  note: 400,
}

const fail = (reason: string) =>
  NextResponse.json({ error: reason }, { status: REASONS[reason] ?? 400 })

/**
 * `POST /api/orders/<MB number>/<proof | confirm | cancel | refund>`: what the team does to an
 * order (plan 21), for the staff screens to call. Owner and staff only. The bank statement, not
 * the customer's receipt, is the proof: `confirm` asks for the reference seen on the statement.
 * Every action can be repeated without effect. A browser request from another site is refused
 * (the cookie would otherwise be sent with it).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ number: string; action: string }> },
) {
  const { number, action } = await params
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(env.NEXT_PUBLIC_SITE_URL).origin) {
    return NextResponse.json({ error: 'origin' }, { status: 403 })
  }

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || user.collection !== 'users' || !isStaffUser(user)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>
  const found = await payload.find({
    collection: 'orders',
    where: { number: { equals: number } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const order = found.docs[0]
  if (!order) return fail('not_found')

  const now = new Date()
  const actor = { id: user.id, role: user.role, collection: 'users' }
  const orderId = order.id

  if (action === 'proof') {
    const result = await withTransaction(payload, (req) =>
      markProofReceived(req, { orderId, actor }, now),
    )
    return result.ok ? NextResponse.json(result) : fail(result.reason)
  }
  if (action === 'confirm') {
    const transactionRef = typeof body.transactionRef === 'string' ? body.transactionRef.trim() : ''
    if (!transactionRef || transactionRef.length > 120) return fail('note')
    const result = await withTransaction(payload, (req) =>
      markOrderPaid(req, { orderId, actor, transactionRef }, now),
    )
    return result.ok ? NextResponse.json(result) : fail(result.reason)
  }
  if (action === 'cancel') {
    const result = await withTransaction(payload, (req) => cancelOrder(req, { orderId }, now))
    return result.ok ? NextResponse.json(result) : fail(result.reason)
  }
  if (action === 'refund') {
    const amountCents = typeof body.amountCents === 'number' ? body.amountCents : NaN
    const reason = typeof body.reason === 'string' ? body.reason : ''
    const result = await withTransaction(payload, (req) =>
      refundOrder(req, { orderId, amountCents, reason, actor }, now),
    )
    return result.ok ? NextResponse.json(result) : fail(result.reason)
  }
  return NextResponse.json({ error: 'unknown_action' }, { status: 404 })
}
