import { describe, expect, it } from 'vitest'

import { formatPublicNumber, PUBLIC_NUMBER_PATTERN, publicNumberYear } from './publicNumber'

describe('formatPublicNumber', () => {
  it('pads the sequence to six digits', () => {
    expect(formatPublicNumber(2027, 123)).toBe('MB-2027-000123')
    expect(formatPublicNumber(2027, 1)).toBe('MB-2027-000001')
  })

  it('keeps growing past a million', () => {
    expect(formatPublicNumber(2030, 1_234_567)).toBe('MB-2030-1234567')
    expect(PUBLIC_NUMBER_PATTERN.test('MB-2030-1234567')).toBe(true)
  })

  it('refuses a broken sequence', () => {
    expect(() => formatPublicNumber(2027, 0)).toThrow()
    expect(() => formatPublicNumber(2027, 1.5)).toThrow()
  })
})

describe('publicNumberYear', () => {
  it('uses the year in Paris, not UTC', () => {
    // 23:30 UTC on 31 December is already 1 January in Paris.
    expect(publicNumberYear(new Date('2026-12-31T23:30:00Z'))).toBe(2027)
    expect(publicNumberYear(new Date('2026-12-31T22:30:00Z'))).toBe(2026)
  })
})
