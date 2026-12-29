import { describe, expect, it } from 'vitest'

import { makeToken, parseSubscription, readToken, subscribeAction } from './newsletter'

const secret = 'a-secret-of-at-least-thirty-two-characters'
const now = new Date('2027-03-01T10:00:00Z')

describe('tokens', () => {
  it('give back the address they were made for', () => {
    const token = makeToken('confirm', 'amina@example.com', secret, now)
    expect(readToken(token, 'confirm', secret, now)).toBe('amina@example.com')
  })

  it('refuse another purpose, another secret and a changed address', () => {
    const token = makeToken('confirm', 'amina@example.com', secret, now)
    expect(readToken(token, 'unsubscribe', secret, now)).toBeNull()
    expect(readToken(token, 'confirm', secret + 'x', now)).toBeNull()
    const [, signature] = token.split('.')
    const forged = `${Buffer.from(JSON.stringify({ e: 'other@example.com', p: 'confirm', x: now.getTime() + 1e9 })).toString('base64url')}.${signature}`
    expect(readToken(forged, 'confirm', secret, now)).toBeNull()
  })

  it('make a confirmation link last 7 days, not more', () => {
    const token = makeToken('confirm', 'a@example.com', secret, now)
    const sixDays = new Date(now.getTime() + 6 * 86_400_000)
    const eightDays = new Date(now.getTime() + 8 * 86_400_000)
    expect(readToken(token, 'confirm', secret, sixDays)).toBe('a@example.com')
    expect(readToken(token, 'confirm', secret, eightDays)).toBeNull()
  })

  it('never expire an unsubscribe link', () => {
    const token = makeToken('unsubscribe', 'a@example.com', secret, now)
    const later = new Date(now.getTime() + 800 * 86_400_000)
    expect(readToken(token, 'unsubscribe', secret, later)).toBe('a@example.com')
  })

  it('refuse garbage without throwing', () => {
    for (const value of [null, undefined, '', 'abc', 'a.b', 'a.b.c', '.', '!!.??']) {
      expect(readToken(value, 'confirm', secret, now)).toBeNull()
    }
  })
})

describe('parseSubscription', () => {
  it('needs a valid address and the box ticked', () => {
    expect(parseSubscription({ email: ' Amina@Example.com ', consent: 'on' })).toEqual({
      ok: true,
      email: 'amina@example.com',
    })
    expect(parseSubscription({ email: 'amina@example.com' })).toEqual({
      ok: false,
      errors: { consent: true },
    })
    expect(parseSubscription({ email: 'nope', consent: 'on' })).toEqual({
      ok: false,
      errors: { email: true },
    })
    expect(parseSubscription({})).toEqual({ ok: false, errors: { email: true, consent: true } })
  })
})

describe('subscribeAction', () => {
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()

  it('creates the first time', () => {
    expect(subscribeAction(null, now)).toBe('create')
  })
  it('does nothing for a confirmed address, so nobody learns who is subscribed', () => {
    expect(subscribeAction({ status: 'confirmed', consentAt: minutesAgo(1) }, now)).toBe('nothing')
  })
  it('sends a new link to a pending address, but not twice within 10 minutes', () => {
    expect(subscribeAction({ status: 'pending', consentAt: minutesAgo(3) }, now)).toBe('wait')
    expect(subscribeAction({ status: 'pending', consentAt: minutesAgo(30) }, now)).toBe('resend')
  })
  it('lets someone who left sign up again', () => {
    expect(subscribeAction({ status: 'unsubscribed', consentAt: minutesAgo(5000) }, now)).toBe(
      'resend',
    )
  })
})
