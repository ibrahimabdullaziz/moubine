import { describe, expect, it } from 'vitest'

import { formatDate, formatDateTime, formatPrice, formatTime, timeZoneLabel } from './format'

// Tuesday 12 January 2027, 16:30 UTC = 17:30 in Paris, 11:30 in Montreal.
const SESSION = '2027-01-12T16:30:00Z'

describe('formatDate', () => {
  it('writes the day in each language, with Latin digits in Arabic as in the designs', () => {
    expect(formatDate(SESSION, 'fr', 'Europe/Paris')).toBe('mardi 12 janvier')
    expect(formatDate(SESSION, 'ar', 'Europe/Paris')).toBe('الثلاثاء 12 يناير')
    expect(formatDate(SESSION, 'en', 'Europe/Paris')).toBe('Tuesday 12 January')
  })

  it('uses the given time zone, not the server one', () => {
    // 23:30 UTC on the 12th is already the 13th in Paris.
    expect(formatDate('2027-01-12T23:30:00Z', 'fr', 'Europe/Paris')).toBe('mercredi 13 janvier')
    expect(formatDate('2027-01-12T23:30:00Z', 'fr', 'America/Montreal')).toBe('mardi 12 janvier')
  })
})

describe('formatTime', () => {
  it('shows a 24-hour time in the visitor’s zone', () => {
    expect(formatTime(SESSION, 'fr', 'Europe/Paris')).toBe('17:30')
    expect(formatTime(SESSION, 'ar', 'Europe/Paris')).toBe('17:30')
    expect(formatTime(SESSION, 'en', 'America/Montreal')).toBe('11:30')
  })

  it('follows daylight saving time', () => {
    // 16:30 UTC in July is 18:30 in Paris (UTC+2).
    expect(formatTime('2027-07-13T16:30:00Z', 'fr', 'Europe/Paris')).toBe('18:30')
  })

  it('rejects an invalid date instead of printing "Invalid Date"', () => {
    expect(() => formatTime('not a date', 'fr', 'Europe/Paris')).toThrow(/Invalid date/)
  })
})

describe('formatDateTime', () => {
  it('joins day and time', () => {
    expect(formatDateTime(SESSION, 'fr', 'Europe/Paris')).toContain('mardi 12 janvier')
    expect(formatDateTime(SESSION, 'fr', 'Europe/Paris')).toContain('17:30')
    expect(formatDateTime(SESSION, 'ar', 'Europe/Paris')).toContain('17:30')
  })
})

describe('timeZoneLabel', () => {
  it('names the zone in the visitor’s language', () => {
    expect(timeZoneLabel('Europe/Paris', 'fr', SESSION)).toBe('heure d’Europe centrale')
    expect(timeZoneLabel('Europe/Paris', 'en', SESSION)).toBe('Central European Time')
    expect(timeZoneLabel('Europe/Paris', 'ar', SESSION)).not.toBe('Europe/Paris')
  })
})

describe('formatPrice', () => {
  it('turns integer cents into a price', () => {
    // Intl puts a narrow no-break space before € in French.
    expect(formatPrice(4500, 'fr')).toBe('45,00\u00a0€')
    expect(formatPrice(4500, 'en')).toBe('€45.00')
    expect(formatPrice(4500, 'ar')).toMatch(/45\.00/)
  })

  it('refuses a fractional amount', () => {
    expect(() => formatPrice(45.5, 'fr')).toThrow(/integer cents/)
  })
})
