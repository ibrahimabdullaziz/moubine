import { createHmac, timingSafeEqual } from 'node:crypto'

const DAY = 24 * 60 * 60 * 1000
export const CONFIRM_TOKEN_DAYS = 30

const encode = (value: string) => Buffer.from(value).toString('base64url')
const sign = (payload: string, secret: string) =>
  createHmac('sha256', secret).update(payload).digest('base64url')

/**
 * The link to a booking's confirmation page. A guest has no account to log in to, so the page
 * that shows their booking is opened by a signed token that names the booking number and lasts
 * 30 days. It only reads: anyone holding the link sees the time and the number, nothing more.
 */
export function makeConfirmToken(number: string, secret: string, now: Date): string {
  const payload = encode(JSON.stringify({ n: number, x: now.getTime() + CONFIRM_TOKEN_DAYS * DAY }))
  return `${payload}.${sign(payload, secret)}`
}

/** The booking number in the token, or null when it is forged or out of date. */
export function readConfirmToken(
  token: string | null | undefined,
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
      n?: unknown
      x?: unknown
    }
    if (typeof data.n !== 'string' || typeof data.x !== 'number' || data.x < now.getTime())
      return null
    return data.n
  } catch {
    return null
  }
}
