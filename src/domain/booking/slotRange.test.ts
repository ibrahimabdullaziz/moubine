import { describe, expect, it } from 'vitest'

import { parseSlotRange } from './slotRange'

const now = new Date('2027-01-10T12:00:00Z')

describe('parseSlotRange', () => {
  it('defaults to a month from now, in French', () => {
    const result = parseSlotRange({ course: 'tajwid' }, now, 60)
    expect(result).toMatchObject({ ok: true, value: { course: 'tajwid', locale: 'fr', from: now } })
    if (result.ok) expect(result.value.to.toISOString()).toBe('2027-02-10T12:00:00.000Z')
  })

  it('never starts in the past and never goes beyond 31 days or the booking horizon', () => {
    const past = parseSlotRange({ course: 'c', from: '2026-01-01', to: '2028-01-01' }, now, 60)
    expect(past.ok && past.value.from).toEqual(now)
    expect(past.ok && past.value.to.toISOString()).toBe('2027-02-10T12:00:00.000Z')
    const short = parseSlotRange({ course: 'c', from: '2027-01-11', to: '2027-03-01' }, now, 20)
    expect(short.ok && short.value.to.toISOString()).toBe('2027-01-30T12:00:00.000Z')
  })

  it('refuses a missing course, nonsense dates, an empty range and a range past the horizon', () => {
    expect(parseSlotRange({}, now, 30).ok).toBe(false)
    expect(parseSlotRange({ course: 'c', from: 'soon' }, now, 30).ok).toBe(false)
    expect(parseSlotRange({ course: 'c', from: '2027-02-01', to: '2027-01-20' }, now, 30).ok).toBe(
      false,
    )
    expect(parseSlotRange({ course: 'c', from: '2027-06-01' }, now, 30).ok).toBe(false)
  })

  it('takes a known language and falls back to French for any other', () => {
    expect(parseSlotRange({ course: 'c', locale: 'ar' }, now, 30)).toMatchObject({
      value: { locale: 'ar' },
    })
    expect(parseSlotRange({ course: 'c', locale: 'de' }, now, 30)).toMatchObject({
      value: { locale: 'fr' },
    })
  })
})
