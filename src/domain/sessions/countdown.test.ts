import { describe, expect, it } from 'vitest'

import { countdown } from './countdown'

const start = new Date('2027-01-12T16:30:00Z')
const at = (iso: string) => new Date(iso)

describe('countdown', () => {
  it('counts minutes under an hour, rounded up', () => {
    expect(countdown(start, at('2027-01-12T16:10:00Z'), 60)).toEqual({
      kind: 'until',
      unit: 'minute',
      value: 20,
    })
    expect(countdown(start, at('2027-01-12T16:29:30Z'), 60)).toEqual({
      kind: 'until',
      unit: 'minute',
      value: 1,
    })
  })

  it('switches to hours when the rounded minutes reach 60', () => {
    // 59 min 30 s rounds up to 60 minutes: shown as "1 hour", never "60 minutes".
    expect(countdown(start, at('2027-01-12T15:30:30Z'), 60)).toEqual({
      kind: 'until',
      unit: 'hour',
      value: 1,
    })
  })

  it('counts whole hours under a day, rounded down', () => {
    expect(countdown(start, at('2027-01-12T14:31:00Z'), 60)).toEqual({
      kind: 'until',
      unit: 'hour',
      value: 1,
    })
    expect(countdown(start, at('2027-01-11T16:31:00Z'), 60)).toEqual({
      kind: 'until',
      unit: 'hour',
      value: 23,
    })
  })

  it('counts days beyond', () => {
    expect(countdown(start, at('2027-01-09T16:30:00Z'), 60)).toEqual({
      kind: 'until',
      unit: 'day',
      value: 3,
    })
  })

  it('is live during the session and past after it', () => {
    expect(countdown(start, start, 60)).toEqual({ kind: 'live' })
    expect(countdown(start, at('2027-01-12T17:29:00Z'), 60)).toEqual({ kind: 'live' })
    expect(countdown(start, at('2027-01-12T17:30:00Z'), 60)).toEqual({ kind: 'past' })
  })
})
