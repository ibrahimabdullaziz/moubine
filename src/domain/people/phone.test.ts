import { describe, expect, it } from 'vitest'

import { splitE164, toE164 } from './phone'

describe('toE164', () => {
  it('adds the country code and drops the national leading 0', () => {
    expect(toE164('FR', '06 12 34 56 78')).toBe('+33612345678')
    expect(toE164('BE', '0470.12.34.56')).toBe('+32470123456')
    expect(toE164('MA', '0612-345678')).toBe('+212612345678')
  })

  it('keeps a number typed with its own code, with + or 00', () => {
    expect(toE164('FR', '+1 514 555 0123')).toBe('+15145550123')
    expect(toE164('FR', '0041 79 123 45 67')).toBe('+41791234567')
  })

  it('returns null for what cannot be a phone number', () => {
    expect(toE164('FR', '')).toBeNull()
    expect(toE164('FR', '12')).toBeNull()
    expect(toE164('FR', 'abc')).toBeNull()
    expect(toE164('FR', '+33 6 12 34 56 78 90 12 34')).toBeNull()
  })
})

describe('splitE164', () => {
  it('finds the country, longest code first', () => {
    expect(splitE164('+352621123456')).toEqual({ country: 'LU', national: '621123456' })
    expect(splitE164('+33612345678')).toEqual({ country: 'FR', national: '612345678' })
  })

  it('returns null for an unknown code or an invalid value', () => {
    expect(splitE164('+81312345678')).toBeNull()
    expect(splitE164('0612345678')).toBeNull()
    expect(splitE164(undefined)).toBeNull()
  })
})
