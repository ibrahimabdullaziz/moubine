import { randomBytes } from 'node:crypto'

import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from 'payload'

import { isDuplicate, isSlotTaken, pgErrorCode } from '@/db/sql'
import type { Locale } from '@/i18n/locales'

const MINUTE = 60_000

export type TrialInput = {
  teacherId: string
  courseId: string
  startsAt: Date
  trialMinutes: number
  bufferMinutes: number
  name: string
  /** E.164. */
  whatsapp: string
  timeZone: string
  locale: Locale
  /** A key the page makes once per form: pressing the button twice books once. */
  requestKey: string
  /** The sentence the person agreed to, saved with the time. */
  consentText: string
  /** Whether this time is still one the engine offers; the database has the last word. */
  isOffered: () => Promise<boolean>
}

export type TrialResult =
  | { ok: true; number: string; bookingId: string; startsAt: string; repeated: boolean }
  | { ok: false; reason: 'slot_gone' | 'slot_taken' | 'already_booked' | 'has_account' }

type Booking = { id: string; number?: string | null; session: unknown }

/**
 * Books a trial lesson for someone with no account: a name and a WhatsApp number are enough.
 * In one transaction it frees holds that ran out, checks the time is still offered, finds or
 * makes a guest account and its student, takes the time (`scheduled`, so nobody else can) and
 * writes the booking as `pending`: it stays so until the institute sees the WhatsApp message
 * and confirms.
 *
 * The rules that must hold under concurrent requests live in the database: one teacher cannot be
 * in two places (exclusion constraint), a student has one trial lesson, a number has one trial
 * waiting at a time, and the request key is unique, so a double press returns the first booking.
 */
export async function createTrialBooking(
  payload: Payload,
  input: TrialInput,
  now: Date,
): Promise<TrialResult> {
  const existing = await findByKey(payload, input.requestKey)
  if (existing) return done(payload, existing, true)

  const req = await createLocalReq({}, payload)
  const started = await initTransaction(req)
  try {
    // Holds that ran out no longer block the teacher's time.
    await payload.update({
      collection: 'sessions',
      where: {
        teacher: { equals: input.teacherId },
        status: { equals: 'held' },
        holdExpiresAt: { less_than: now.toISOString() },
      },
      data: { status: 'expired' },
      overrideAccess: true,
      req,
    })

    if (!(await input.isOffered())) {
      if (started) await killTransaction(req)
      return { ok: false, reason: 'slot_gone' }
    }

    const account = await guestAccount(payload, req, input, now)
    if (!account) {
      if (started) await killTransaction(req)
      return { ok: false, reason: 'has_account' }
    }
    const student = await guestStudent(payload, req, account, input.name)

    const endsAt = new Date(input.startsAt.getTime() + input.trialMinutes * MINUTE)
    const session = await payload.create({
      collection: 'sessions',
      data: {
        teacher: input.teacherId,
        course: input.courseId,
        kind: 'trial',
        status: 'scheduled',
        startsAt: input.startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        blockedUntil: new Date(endsAt.getTime() + input.bufferMinutes * MINUTE).toISOString(),
      },
      overrideAccess: true,
      req,
    })
    const booking = await payload.create({
      collection: 'bookings',
      data: {
        session: session.id,
        student,
        status: 'pending',
        source: 'web',
        whatsapp: input.whatsapp,
        isTrial: true,
        requestKey: input.requestKey,
      },
      overrideAccess: true,
      req,
    })
    if (started) await commitTransaction(req)
    return {
      ok: true,
      number: booking.number!,
      bookingId: String(booking.id),
      startsAt: input.startsAt.toISOString(),
      repeated: false,
    }
  } catch (error) {
    if (started) await killTransaction(req)
    if (isSlotTaken(error)) return { ok: false, reason: 'slot_taken' }
    if (isDuplicate(error) || pgErrorCode(error) === '23505') {
      // The same press twice: the first booking is the answer. Anything else is a second trial.
      const first = await findByKey(payload, input.requestKey)
      if (first) return done(payload, first, true)
      return { ok: false, reason: 'already_booked' }
    }
    throw error
  }
}

async function findByKey(payload: Payload, requestKey: string): Promise<Booking | null> {
  const found = await payload.find({
    collection: 'bookings',
    where: { requestKey: { equals: requestKey } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return (found.docs[0] as unknown as Booking | undefined) ?? null
}

function done(_payload: Payload, booking: Booking, repeated: boolean): TrialResult {
  const session = booking.session as { startsAt?: string } | string
  return {
    ok: true,
    number: booking.number!,
    bookingId: String(booking.id),
    startsAt: typeof session === 'object' && session.startsAt ? session.startsAt : '',
    repeated,
  }
}

/** The guest account of this number, made on the first request. A real account of the number is not reused. */
async function guestAccount(
  payload: Payload,
  req: PayloadRequest,
  input: TrialInput,
  now: Date,
): Promise<string | null> {
  const found = await payload.find({
    collection: 'users',
    where: { whatsapp: { equals: input.whatsapp } },
    limit: 5,
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (found.docs.some((user) => !user.guest)) return null
  const guest = found.docs[0]
  if (guest) return String(guest.id)

  const at = now.toISOString()
  const created = await payload.create({
    collection: 'users',
    data: {
      // No one knows this password and the address cannot receive mail: the account only holds
      // the person's name, number and agreement until they complete it (plan 21).
      email: `guest-${randomBytes(8).toString('hex')}@guest.invalid`,
      password: randomBytes(24).toString('hex'),
      name: input.name,
      whatsapp: input.whatsapp,
      guest: true,
      role: 'customer',
      status: 'active',
      preferredLanguage: input.locale,
      timezone: input.timeZone,
      consents: { whatsappConsentAt: at, whatsappConsentText: input.consentText },
    },
    disableVerificationEmail: true,
    overrideAccess: true,
    req,
  })
  return String(created.id)
}

async function guestStudent(
  payload: Payload,
  req: PayloadRequest,
  account: string,
  name: string,
): Promise<string> {
  const found = await payload.find({
    collection: 'students',
    where: { account: { equals: account } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  if (found.docs[0]) return String(found.docs[0].id)
  const created = await payload.create({
    collection: 'students',
    data: { account, displayName: name, isChild: false },
    overrideAccess: true,
    req,
  })
  return String(created.id)
}
