import { describe, expect, it } from 'vitest'

import { isE164, isTimeZone, normalizePhone } from './contact'

describe('isE164', () => {
  it.each(['+33612345678', '+212612345678', '+15145551234', '+201001234567'])(
    'accepts %s',
    (phone) => expect(isE164(phone)).toBe(true),
  )

  it.each([
    '0612345678',
    '33612345678',
    '+0612345678',
    '+33 6 12 34 56 78',
    '+3361234567890123',
    '',
  ])('rejects %j', (phone) => expect(isE164(phone)).toBe(false))
})

describe('normalizePhone', () => {
  it('removes what people type between the digits', () => {
    expect(normalizePhone(' +33 6.12-34 (56) 78 ')).toBe('+33612345678')
  })
})

describe('isTimeZone', () => {
  it.each(['Europe/Paris', 'America/Montreal', 'Africa/Casablanca', 'UTC'])('accepts %s', (zone) =>
    expect(isTimeZone(zone)).toBe(true),
  )

  it.each(['Paris', 'GMT+1', 'Europe/Nowhere', ''])('rejects %j', (zone) =>
    expect(isTimeZone(zone)).toBe(false),
  )
})
