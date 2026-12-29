import { createHmac, timingSafeEqual } from 'node:crypto'

import { z } from 'zod'

/**
 * The newsletter's double opt-in (plan 16), without a database. The links in the e-mails carry a
 * signed token instead of a stored one: it names the address and what the link is for, and the
 * server checks the signature, so nobody can confirm or cancel an address they did not receive
 * a link for. A confirmation link lasts 7 days, an unsubscribe link does not expire (a message
 * from last year must still let the reader leave).
 */
export type TokenPurpose = 'confirm' | 'unsubscribe'

export const CONFIRM_DAYS = 7
const DAY = 24 * 60 * 60 * 1000

const encode = (value: string) => Buffer.from(value).toString('base64url')

function sign(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function makeToken(purpose: TokenPurpose, email: string, secret: string, now: Date): string {
  const expires = purpose === 'confirm' ? now.getTime() + CONFIRM_DAYS * DAY : null
  const payload = encode(JSON.stringify({ e: email, p: purpose, x: expires }))
  return `${payload}.${sign(payload, secret)}`
}

/** The address the token was made for, or null when it is forged, for another use, or expired. */
export function readToken(
  token: string | null | undefined,
  purpose: TokenPurpose,
  secret: string,
  now: Date,
): string | null {
  if (!token) return null
  const [payload, signature, extra] = token.split('.')
  if (!payload || !signature || extra !== undefined) return null
  const expected = Buffer.from(sign(payload, secret))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as {
      e?: unknown
      p?: unknown
      x?: unknown
    }
    if (typeof data.e !== 'string' || data.p !== purpose) return null
    if (purpose === 'confirm' && (typeof data.x !== 'number' || data.x < now.getTime())) return null
    return data.e
  } catch {
    return null
  }
}

const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email())

export type SubscribeParse =
  { ok: true; email: string } | { ok: false; errors: { email?: true; consent?: true } }

/** The sign-up form: a valid address, and the consent box ticked (it is never ticked for you). */
export function parseSubscription(raw: Record<string, unknown>): SubscribeParse {
  const email = emailSchema.safeParse(raw.email ?? '')
  const consent = raw.consent === 'on' || raw.consent === 'true'
  if (email.success && consent) return { ok: true, email: email.data }
  return {
    ok: false,
    errors: { ...(email.success ? {} : { email: true }), ...(consent ? {} : { consent: true }) },
  }
}

export type SubscriberState = {
  status: 'pending' | 'confirmed' | 'unsubscribed'
  consentAt?: string | null
}

export const RESEND_AFTER_MINUTES = 10

/**
 * What a sign-up for an address does. A confirmed address changes nothing and says nothing
 * different (the answer must not tell a stranger who is subscribed). A pending or unsubscribed
 * one gets a new confirmation link, but not more than one every 10 minutes.
 */
export function subscribeAction(
  existing: SubscriberState | null,
  now: Date,
): 'create' | 'resend' | 'nothing' | 'wait' {
  if (!existing) return 'create'
  if (existing.status === 'confirmed') return 'nothing'
  const last = existing.consentAt ? new Date(existing.consentAt).getTime() : 0
  return now.getTime() - last < RESEND_AFTER_MINUTES * 60 * 1000 ? 'wait' : 'resend'
}
