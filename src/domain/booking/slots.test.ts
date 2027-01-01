import { describe, expect, it } from 'vitest'

import { localDateHour } from './slotDays'
import {
  computeSlots,
  zonedTimeToUtc,
  type AvailabilityException,
  type AvailabilityRule,
  type SlotInput,
} from './slots'

const iso = (date: Date) => date.toISOString().slice(0, 16) + 'Z'

const base: SlotInput = {
  rules: [],
  exceptions: [],
  busy: [],
  teacherTimeZone: 'Africa/Cairo',
  from: new Date('2027-01-01T00:00:00Z'),
  to: new Date('2027-12-31T00:00:00Z'),
  now: new Date('2026-12-01T00:00:00Z'),
  lessonMinutes: 60,
  bufferMinutes: 10,
  stepMinutes: 60,
  minNoticeHours: 12,
}

const rule = (
  weekday: AvailabilityRule['weekday'],
  startTime: string,
  endTime: string,
  extra: Partial<AvailabilityRule> = {},
): AvailabilityRule => ({ weekday, startTime, endTime, ...extra })

/** The one slot of a teacher who works a single hour, on one date. */
function oneHour(date: string, teacherTimeZone: string, time = '18:00') {
  const [h, m] = time.split(':').map(Number) as [number, number]
  const end = `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  const start = new Date(`${date}T00:00:00Z`)
  return computeSlots({
    ...base,
    teacherTimeZone,
    rules: [
      rule(
        ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][start.getUTCDay()] as never,
        time,
        end,
        { validFrom: date, validTo: date },
      ),
    ],
  })
}

describe('a teacher in Cairo at 18:00 and a student in Paris', () => {
  it.each([
    ['2027-01-15', '16:00', 17],
    ['2027-04-10', '16:00', 18],
    ['2027-07-15', '15:00', 17],
  ])('%s is %s UTC, and %s:00 in Paris', (date, utc, paris) => {
    const [slot, ...others] = oneHour(date, 'Africa/Cairo')
    expect(others).toEqual([])
    expect(iso(slot!.startsAt)).toBe(`${date}T${utc}Z`)
    expect(localDateHour(slot!.startsAt.toISOString(), 'Europe/Paris')).toEqual({
      date,
      hour: paris,
    })
  })
})

describe('the night the clocks change', () => {
  it('moves a time that does not exist forward, and takes the first of a time that exists twice', () => {
    // Paris, 28 March 2027: 02:00 becomes 03:00.
    expect(iso(zonedTimeToUtc('2027-03-28', '02:30', 'Europe/Paris'))).toBe('2027-03-28T01:30Z')
    // Paris, 31 October 2027: 03:00 becomes 02:00, so 02:30 happens twice (00:30Z and 01:30Z).
    expect(iso(zonedTimeToUtc('2027-10-31', '02:30', 'Europe/Paris'))).toBe('2027-10-31T00:30Z')
    // An ordinary day on each side.
    expect(iso(zonedTimeToUtc('2027-03-27', '02:30', 'Europe/Paris'))).toBe('2027-03-27T01:30Z')
    expect(iso(zonedTimeToUtc('2027-03-29', '02:30', 'Europe/Paris'))).toBe('2027-03-29T00:30Z')
  })

  it('offers the real hours of that day: 01:00 to 05:00 in Paris is three hours long', () => {
    const slots = computeSlots({
      ...base,
      teacherTimeZone: 'Europe/Paris',
      // 28 March 2027 is a Sunday.
      rules: [rule('sun', '01:00', '05:00', { validFrom: '2027-03-28', validTo: '2027-03-28' })],
      bufferMinutes: 0,
    })
    expect(slots.map((slot) => iso(slot.startsAt))).toEqual([
      '2027-03-28T00:00Z',
      '2027-03-28T01:00Z',
      '2027-03-28T02:00Z',
    ])
  })
})

describe('a student in Montreal', () => {
  it('sees a late Cairo slot on the day before', () => {
    // 01:00 in Cairo on 2027-01-15 (UTC+2) is 23:00 on the 14th in UTC, 18:00 on the 14th in Montreal.
    const [slot] = oneHour('2027-01-15', 'Africa/Cairo', '01:00')
    expect(iso(slot!.startsAt)).toBe('2027-01-14T23:00Z')
    expect(localDateHour(slot!.startsAt.toISOString(), 'America/Toronto')).toEqual({
      date: '2027-01-14',
      hour: 18,
    })
  })
})

describe('hours past midnight, days off and extra days', () => {
  it('works with two rules, the second starting at 00:00 and the first ending at 24:00', () => {
    const slots = computeSlots({
      ...base,
      teacherTimeZone: 'Africa/Cairo',
      bufferMinutes: 0,
      rules: [
        rule('fri', '23:00', '24:00', { validFrom: '2027-01-15', validTo: '2027-01-15' }),
        rule('sat', '00:00', '01:00', { validFrom: '2027-01-16', validTo: '2027-01-16' }),
      ],
    })
    expect(slots.map((slot) => iso(slot.startsAt))).toEqual([
      '2027-01-15T21:00Z',
      '2027-01-15T22:00Z',
    ])
  })

  it('removes a day off and adds an extra day', () => {
    const rules = [rule('fri', '18:00', '19:00')]
    const exceptions: AvailabilityException[] = [
      { date: '2027-01-15', type: 'off' },
      { date: '2027-01-16', type: 'extra', startTime: '10:00', endTime: '11:00' },
    ]
    const slots = computeSlots({
      ...base,
      rules,
      exceptions,
      from: new Date('2027-01-14T00:00:00Z'),
      to: new Date('2027-01-23T00:00:00Z'),
    })
    expect(slots.map((slot) => iso(slot.startsAt))).toEqual([
      '2027-01-16T08:00Z',
      '2027-01-22T16:00Z',
    ])
  })

  it('removes only the hours of a partial day off', () => {
    const slots = computeSlots({
      ...base,
      rules: [rule('fri', '16:00', '20:00')],
      exceptions: [{ date: '2027-01-15', type: 'off', startTime: '17:00', endTime: '18:00' }],
      from: new Date('2027-01-15T00:00:00Z'),
      to: new Date('2027-01-16T00:00:00Z'),
      bufferMinutes: 0,
    })
    // 16:00-17:00 and 18:00-20:00 in Cairo (UTC+2).
    expect(slots.map((slot) => iso(slot.startsAt))).toEqual([
      '2027-01-15T14:00Z',
      '2027-01-15T16:00Z',
      '2027-01-15T17:00Z',
    ])
  })

  it('does not use a rule outside its dates', () => {
    const slots = computeSlots({
      ...base,
      rules: [rule('fri', '18:00', '19:00', { validFrom: '2027-02-01' })],
      from: new Date('2027-01-01T00:00:00Z'),
      to: new Date('2027-02-01T00:00:00Z'),
    })
    expect(slots).toEqual([])
  })
})

describe('what is not offered', () => {
  it('does not offer a 60 minute lesson in a 45 minute gap', () => {
    expect(
      computeSlots({ ...base, rules: [rule('fri', '18:00', '18:45')], bufferMinutes: 0 }),
    ).toEqual([])
  })

  it('keeps the rest time after a session, and allows a start just after it', () => {
    const slots = computeSlots({
      ...base,
      rules: [rule('fri', '16:00', '20:00')],
      from: new Date('2027-01-15T00:00:00Z'),
      to: new Date('2027-01-16T00:00:00Z'),
      // A session 16:00-17:00 in Cairo, blocked until 17:10.
      busy: [
        {
          startsAt: new Date('2027-01-15T14:00:00Z'),
          blockedUntil: new Date('2027-01-15T15:10:00Z'),
        },
      ],
      stepMinutes: 30,
    })
    expect(slots.map((slot) => iso(slot.startsAt))).toEqual([
      '2027-01-15T15:30Z',
      '2027-01-15T16:00Z',
      '2027-01-15T16:30Z',
      '2027-01-15T17:00Z',
    ])
  })

  it('keeps the rest time before the next session: the lesson plus the rest must fit', () => {
    const slots = computeSlots({
      ...base,
      rules: [rule('fri', '16:00', '20:00')],
      from: new Date('2027-01-15T00:00:00Z'),
      to: new Date('2027-01-16T00:00:00Z'),
      // A session at 17:00 in Cairo (15:00Z). A lesson from 14:00Z ends at 15:00Z but needs ten
      // minutes of rest first, so it is not offered; the session blocks until 16:10Z.
      busy: [
        {
          startsAt: new Date('2027-01-15T15:00:00Z'),
          blockedUntil: new Date('2027-01-15T16:10:00Z'),
        },
      ],
      stepMinutes: 30,
    })
    expect(slots.map((slot) => iso(slot.startsAt))).toEqual([
      '2027-01-15T16:30Z',
      '2027-01-15T17:00Z',
    ])
  })

  it('drops the past and what is too close to now', () => {
    const slots = computeSlots({
      ...base,
      rules: [rule('fri', '10:00', '20:00')],
      now: new Date('2027-01-15T06:00:00Z'),
      minNoticeHours: 4,
      from: new Date('2027-01-15T00:00:00Z'),
      to: new Date('2027-01-16T00:00:00Z'),
      bufferMinutes: 0,
    })
    // Notice ends 10:00Z = 12:00 in Cairo.
    expect(iso(slots[0]!.startsAt)).toBe('2027-01-15T10:00Z')
    expect(
      slots.every((slot) => slot.startsAt.getTime() >= Date.parse('2027-01-15T10:00:00Z')),
    ).toBe(true)
  })
})

describe('speed', () => {
  it('computes a month of a busy week in well under 50 ms', () => {
    const rules = (['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const).map((day) =>
      rule(day, '09:00', '22:00'),
    )
    const busy = Array.from({ length: 60 }, (_, index) => {
      const start = Date.parse('2027-03-01T10:00:00Z') + index * 12 * 3600_000
      return { startsAt: new Date(start), blockedUntil: new Date(start + 70 * 60_000) }
    })
    const input: SlotInput = {
      ...base,
      teacherTimeZone: 'Europe/Paris',
      rules,
      busy,
      stepMinutes: 30,
      from: new Date('2027-03-01T00:00:00Z'),
      to: new Date('2027-04-01T00:00:00Z'),
    }
    computeSlots(input)
    const started = performance.now()
    const slots = computeSlots(input)
    expect(performance.now() - started).toBeLessThan(50)
    expect(slots.length).toBeGreaterThan(500)
  })
})
