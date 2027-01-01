import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { withTransaction } from '@/db/transaction'
import { balanceOf } from '@/domain/credit/ledger'
import {
  cancelOrder,
  createOrder,
  expireStaleOrders,
  markOrderPaid,
  markProofReceived,
  refundOrder,
} from '@/domain/orders/orders'
import config from '@/payload.config'
import type { User } from '@/payload-types'

import { userData } from '../helpers/userData'

/**
 * Orders and manual payment on the real database: the order keeps a copy of what was sold, a
 * payment confirmed twice (even at the same instant) credits once, someone else's order is not
 * theirs to pay, and a refund takes back only what is unspent. Rows stay (the ledger cannot be
 * deleted). Run on a scratch database.
 */

const run = Date.now()
const now = new Date('2031-03-01T10:00:00Z')
const FAMILY = { enabled: true, percent: 10, from: 2 }
const NO_FAMILY = { enabled: false, percent: 0, from: 2 }
let payload: Payload
let staff: User
let createdOwner: { id: string } | undefined
let packageId: string
let counter = 0

const actor = () => ({ id: staff.id, role: staff.role, collection: 'users' })

async function account(students = 1) {
  const user = await payload.create({
    collection: 'users',
    data: userData({
      email: `orders-${run}-${counter++}@example.com`,
      password: 'le-thé-à-la-menthe-42',
      name: 'Orders Test',
    }),
  })
  const ids: string[] = []
  for (let index = 0; index < students; index++) {
    const doc = await payload.create({
      collection: 'students',
      data: { account: user.id, displayName: `Élève ${index}`, isChild: false },
      overrideAccess: true,
    })
    ids.push(doc.id)
  }
  return { userId: user.id, students: ids }
}

const order = (userId: string, studentId: string, family = NO_FAMILY) =>
  withTransaction(payload, (req) =>
    createOrder(req, { accountId: userId, studentId, packageId, family }),
  )

async function newOrder(students = 1, family = NO_FAMILY) {
  const holder = await account(students)
  const made = await order(holder.userId, holder.students[0]!, family)
  if (!made.ok) throw new Error(`order refused: ${made.reason}`)
  return { ...holder, ...made }
}

const pay = (orderId: string, at = now, transactionRef = 'VIR-1') =>
  withTransaction(payload, (req) =>
    markOrderPaid(req, { orderId, actor: actor(), transactionRef }, at),
  )

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    createdOwner = await payload.create({
      collection: 'users',
      data: userData({
        email: `orders-owner-${run}@example.com`,
        password: 'orders-password-123',
        name: 'Owner',
        role: 'owner',
      }),
    })
  }
  staff = await payload.create({
    collection: 'users',
    data: userData({
      email: `orders-staff-${run}@example.com`,
      password: 'orders-password-123',
      name: 'Staff',
      role: 'staff',
    }),
  })
  const pack = await payload.create({
    collection: 'packages',
    locale: 'fr',
    data: {
      name: `Forfait test ${run}`,
      minutes: 240,
      lessonMinutes: 60,
      validityDays: 90,
      priceCents: 12000,
      currency: 'EUR',
      kind: 'individual',
      publishedLocales: ['fr'],
      isPlaceholder: false,
      active: true,
    },
  })
  packageId = pack.id
})

afterAll(async () => {
  if (createdOwner) {
    await payload.db.deleteOne({ collection: 'users', where: { id: { equals: createdOwner.id } } })
  }
  await payload.destroy()
})

describe('createOrder', () => {
  it('keeps a copy of what was sold, so a later price change does not touch it', async () => {
    const made = await newOrder()
    const stored = await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })
    expect(stored).toMatchObject({
      status: 'awaiting_payment',
      provider: 'manual',
      packageName: `Forfait test ${run}`,
      minutes: 240,
      validityDays: 90,
      listPriceCents: 12000,
      discountCents: 0,
      amountCents: 12000,
    })
    expect(stored.number).toMatch(/^MB-\d{4}-\d{6}$/)

    await payload.update({
      collection: 'packages',
      id: packageId,
      locale: 'fr',
      data: { priceCents: 20000 },
    })
    const again = await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })
    expect(again.amountCents).toBe(12000)
    await payload.update({
      collection: 'packages',
      id: packageId,
      locale: 'fr',
      data: { priceCents: 12000 },
    })
  })

  it('applies the family discount from the second student', async () => {
    const family = await newOrder(2, FAMILY)
    const stored = await payload.findByID({ collection: 'orders', id: family.orderId, depth: 0 })
    expect(stored).toMatchObject({ listPriceCents: 12000, discountCents: 1200, amountCents: 10800 })
    const single = await newOrder(1, FAMILY)
    expect(
      (await payload.findByID({ collection: 'orders', id: single.orderId, depth: 0 }))
        .discountCents,
    ).toBe(0)
  })

  it('refuses a student who is not on the account, and a package not for sale', async () => {
    const mine = await account()
    const other = await account()
    expect(await order(mine.userId, other.students[0]!)).toEqual({ ok: false, reason: 'student' })

    const sample = await payload.create({
      collection: 'packages',
      locale: 'fr',
      data: {
        name: `Exemple ${run}`,
        minutes: 60,
        lessonMinutes: 60,
        validityDays: 30,
        priceCents: 0,
        currency: 'EUR',
        kind: 'individual',
        publishedLocales: ['fr'],
        isPlaceholder: true,
      },
    })
    const result = await withTransaction(payload, (req) =>
      createOrder(req, {
        accountId: mine.userId,
        studentId: mine.students[0]!,
        packageId: sample.id,
        family: NO_FAMILY,
      }),
    )
    expect(result).toEqual({ ok: false, reason: 'package' })
  })
})

describe('the manual payment journey', () => {
  it('goes from the order to a receipt, a lot and a balance', async () => {
    const made = await newOrder()
    const seen = await withTransaction(payload, (req) =>
      markProofReceived(req, { orderId: made.orderId, actor: actor() }, now),
    )
    expect(seen).toEqual({ ok: true, repeated: false })
    const reviewed = await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })
    expect(reviewed).toMatchObject({ status: 'under_review', proofReceivedBy: staff.id })
    expect(reviewed.proofReceivedAt).toBe(now.toISOString())

    const paid = await pay(made.orderId)
    expect(paid).toMatchObject({ ok: true, repeated: false })
    expect(paid.ok && paid.receiptNumber).toMatch(/^R-2031-\d{6}$/)

    const stored = await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })
    expect(stored).toMatchObject({ status: 'paid', confirmedBy: staff.id, transactionRef: 'VIR-1' })
    expect(stored.paidAt).toBe(now.toISOString())

    const balance = await withTransaction(payload, (req) => balanceOf(req, made.students[0]!, now))
    expect(balance.available).toBe(240)
    const lot = balance.lots[0]!
    expect(lot.expiresAt.toISOString()).toBe(
      new Date(now.getTime() + 90 * 86_400_000).toISOString(),
    )
  })

  it('credits once when a payment is confirmed twice, one after the other or at once', async () => {
    const made = await newOrder()
    const first = await pay(made.orderId)
    const second = await pay(made.orderId)
    expect(second).toMatchObject({ ok: true, repeated: true })
    expect(first.ok && second.ok && second.receiptNumber).toBe(first.ok && first.receiptNumber)
    expect(
      (await withTransaction(payload, (req) => balanceOf(req, made.students[0]!, now))).total,
    ).toBe(240)

    const racing = await newOrder()
    const results = await Promise.all([
      pay(racing.orderId),
      pay(racing.orderId),
      pay(racing.orderId),
    ])
    expect(results.every((result) => result.ok)).toBe(true)
    expect(results.filter((result) => result.ok && !result.repeated)).toHaveLength(1)
    const balance = await withTransaction(payload, (req) =>
      balanceOf(req, racing.students[0]!, now),
    )
    expect(balance.total).toBe(240)
    expect(balance.lots).toHaveLength(1)
  })

  it('writes the audit log without the amount of anyone’s contact details', async () => {
    const made = await newOrder()
    await pay(made.orderId)
    const audit = await payload.find({
      collection: 'audit-log',
      where: { action: { equals: 'order.paid' }, entityId: { equals: made.orderId } },
      depth: 0,
      overrideAccess: true,
    })
    expect(audit.docs).toHaveLength(1)
    expect(audit.docs[0]).toMatchObject({ actorRole: 'staff' })
    expect(JSON.stringify(audit.docs[0]!.changes)).not.toMatch(/@|\+33/)
  })

  it('refuses to confirm a cancelled order, and cancels a waiting one once', async () => {
    const made = await newOrder()
    const cancel = () =>
      withTransaction(payload, (req) => cancelOrder(req, { orderId: made.orderId }, now))
    expect(await cancel()).toEqual({ ok: true, repeated: false })
    expect(await cancel()).toEqual({ ok: true, repeated: true })
    expect(await pay(made.orderId)).toEqual({ ok: false, reason: 'status' })
    expect(
      (await withTransaction(payload, (req) => balanceOf(req, made.students[0]!, now))).total,
    ).toBe(0)
  })

  it('cannot go back from paid to review', async () => {
    const made = await newOrder()
    await pay(made.orderId)
    const result = await withTransaction(payload, (req) =>
      markProofReceived(req, { orderId: made.orderId, actor: actor() }, now),
    )
    expect(result).toEqual({ ok: false, reason: 'status' })
  })
})

describe('refundOrder', () => {
  it('takes back only the minutes not used, closes the lot and records the amount and the reason', async () => {
    const made = await newOrder()
    await pay(made.orderId)
    // Use one lesson of the package, then refund the order.
    const { spend } = await import('@/domain/credit/ledger')
    const session = await payload.create({
      collection: 'sessions',
      data: {
        teacher: (
          await payload.create({
            collection: 'teachers',
            locale: 'fr',
            data: {
              name: `Orders ${run} ${counter++}`,
              gender: 'female',
              headline: 'Test',
              timezone: 'Europe/Paris',
              publishedLocales: ['fr'],
              active: false,
            },
          })
        ).id,
        kind: 'individual',
        status: 'scheduled',
        startsAt: new Date(now.getTime() + 5 * 86_400_000).toISOString(),
        endsAt: new Date(now.getTime() + 5 * 86_400_000 + 60_000).toISOString(),
        blockedUntil: new Date(now.getTime() + 5 * 86_400_000 + 60_000).toISOString(),
      },
      overrideAccess: true,
    })
    const booking = await payload.create({
      collection: 'bookings',
      data: {
        session: session.id,
        student: made.students[0]!,
        status: 'pending',
        source: 'web',
        whatsapp: '+33612345678',
      },
      overrideAccess: true,
    })
    await withTransaction(payload, (req) =>
      spend(
        req,
        {
          studentId: made.students[0]!,
          bookingId: booking.id,
          minutes: 60,
          sessionStartsAt: new Date(session.startsAt),
        },
        now,
      ),
    )

    const refund = (amountCents: number, reason = 'Demande du client') =>
      withTransaction(payload, (req) =>
        refundOrder(req, { orderId: made.orderId, amountCents, reason, actor: actor() }, now),
      )
    expect(await refund(99_999)).toEqual({ ok: false, reason: 'amount' })
    expect(await refund(5000, ' ')).toEqual({ ok: false, reason: 'note' })
    expect(await refund(9000)).toEqual({ ok: true, repeated: false, minutesTaken: 180 })
    expect(await refund(9000)).toMatchObject({ ok: true, repeated: true })

    const stored = await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })
    expect(stored).toMatchObject({
      status: 'refunded',
      refundedCents: 9000,
      refundReason: 'Demande du client',
    })
    const balance = await withTransaction(payload, (req) => balanceOf(req, made.students[0]!, now))
    expect(balance.total).toBe(0)
    expect(balance.lots[0]).toMatchObject({ status: 'refunded', remaining: 0 })
  })

  it('refuses an order that was never paid', async () => {
    const made = await newOrder()
    const result = await withTransaction(payload, (req) =>
      refundOrder(
        req,
        { orderId: made.orderId, amountCents: 100, reason: 'Erreur', actor: actor() },
        now,
      ),
    )
    expect(result).toEqual({ ok: false, reason: 'status' })
  })
})

describe('expireStaleOrders', () => {
  it('cancels orders unpaid after 5 days and leaves newer and paid ones', async () => {
    const old = await newOrder()
    const fresh = await newOrder()
    const paid = await newOrder()
    await pay(paid.orderId)
    // Six days later: the three orders are "created" now in real time, so ask from the future.
    const future = new Date(Date.now() + 6 * 86_400_000)
    const cancelled = await expireStaleOrders(payload, future)
    expect(cancelled).toBeGreaterThanOrEqual(2)
    const status = async (orderId: string) =>
      (await payload.findByID({ collection: 'orders', id: orderId, depth: 0 })).status
    expect(await status(old.orderId)).toBe('cancelled')
    expect(await status(paid.orderId)).toBe('paid')
    // Asked from today, nothing of this run is old enough: a new order stays.
    const newest = await newOrder()
    await expireStaleOrders(payload, new Date())
    expect(await status(newest.orderId)).toBe('awaiting_payment')
    expect(await status(fresh.orderId)).toBe('cancelled')
  })
})

describe('the bank details on orders', () => {
  it('can only be changed by the owner, and a change is audited without the values', async () => {
    const before = await payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true })
    const iban = `FR76 0000 ${run} 0000`
    // Staff cannot write the settings at all.
    await expect(
      payload.updateGlobal({
        slug: 'settings',
        data: { bankTransfer: { iban } },
        user: { ...staff, collection: 'users' },
        overrideAccess: false,
      }),
    ).rejects.toThrow()

    await payload.updateGlobal({
      slug: 'settings',
      data: { bankTransfer: { iban, accountHolder: 'Moubine Institut' } },
      overrideAccess: true,
    })
    const audit = await payload.find({
      collection: 'audit-log',
      where: { action: { equals: 'settings.transfer_changed' } },
      sort: '-createdAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const changes = JSON.stringify(audit.docs[0]!.changes)
    expect(changes).toContain('iban')
    expect(changes).not.toContain(String(run))
    expect(changes).not.toContain('Moubine Institut')

    // Restore what was there before.
    await payload.updateGlobal({
      slug: 'settings',
      data: {
        bankTransfer: {
          iban: before.bankTransfer?.iban ?? '',
          accountHolder: before.bankTransfer?.accountHolder ?? '',
        },
      },
      overrideAccess: true,
    })
  })
})

describe('POST /api/orders/<number>/<action>', () => {
  async function call(
    number: string,
    action: string,
    token: string | null,
    body: unknown = {},
    origin?: string,
  ) {
    const { POST } = await import('@/app/api/orders/[number]/[action]/route')
    return POST(
      new Request(`http://localhost:3000/api/orders/${number}/${action}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `JWT ${token}` } : {}),
          ...(origin ? { origin } : {}),
        },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ number, action }) },
    )
  }

  const login = async (email: string, password: string) =>
    (await payload.login({ collection: 'users', data: { email, password } })).token!

  it('is for staff only: nobody, a customer and a foreign site are refused', async () => {
    const made = await newOrder()
    const stored = await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })
    const number = stored.number!

    expect((await call(number, 'proof', null)).status).toBe(403)
    const customer = await payload.findByID({ collection: 'users', id: made.userId, depth: 0 })
    expect(
      (await call(number, 'proof', await login(customer.email, 'le-thé-à-la-menthe-42'))).status,
    ).toBe(403)
    const token = await login(`orders-staff-${run}@example.com`, 'orders-password-123')
    expect((await call(number, 'proof', token, {}, 'https://evil.example')).status).toBe(403)
    expect((await call('MB-0000-000000', 'proof', token)).status).toBe(404)
    expect((await call(number, 'frobnicate', token)).status).toBe(404)
    expect(
      (await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })).status,
    ).toBe('awaiting_payment')
  })

  it('walks an order from the receipt to the refund, each step safe to repeat', async () => {
    const made = await newOrder()
    const number = (await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 }))
      .number!
    const token = await login(`orders-staff-${run}@example.com`, 'orders-password-123')

    expect((await call(number, 'proof', token)).status).toBe(200)
    expect((await call(number, 'proof', token)).status).toBe(200)
    // The bank reference is required to confirm.
    expect((await call(number, 'confirm', token, {})).status).toBe(400)
    const paid = await call(number, 'confirm', token, { transactionRef: 'VIR-2031-77' })
    expect(paid.status).toBe(200)
    expect(await paid.json()).toMatchObject({ ok: true, repeated: false })
    expect(
      await (await call(number, 'confirm', token, { transactionRef: 'VIR-2031-77' })).json(),
    ).toMatchObject({ repeated: true })
    expect((await call(number, 'cancel', token)).status).toBe(409)
    expect((await call(number, 'refund', token, { amountCents: 500, reason: '' })).status).toBe(400)
    expect(
      (await call(number, 'refund', token, { amountCents: 12000, reason: 'Erreur de commande' }))
        .status,
    ).toBe(200)
    expect(
      (await payload.findByID({ collection: 'orders', id: made.orderId, depth: 0 })).status,
    ).toBe('refunded')
  })
})
