import { describe, expect, it } from 'vitest'

import { groupSlotsByDay, localDateHour } from './slotDays'

describe('groupSlotsByDay', () => {
  const days = ['2027-01-11', '2027-01-12', '2027-01-13']

  it('splits morning and afternoon in local time and keeps empty days', () => {
    const slots = [
      '2027-01-12T16:30:00Z', // 17:30 Paris
      '2027-01-12T08:30:00Z', // 09:30 Paris
      '2027-01-12T10:59:00Z', // 11:59 Paris: still morning
      '2027-01-12T11:00:00Z', // 12:00 Paris: afternoon
    ]
    expect(groupSlotsByDay(slots, days, 'Europe/Paris')).toEqual([
      { date: '2027-01-11', morning: [], afternoon: [] },
      {
        date: '2027-01-12',
        morning: ['2027-01-12T08:30:00Z', '2027-01-12T10:59:00Z'],
        afternoon: ['2027-01-12T11:00:00Z', '2027-01-12T16:30:00Z'],
      },
      { date: '2027-01-13', morning: [], afternoon: [] },
    ])
  })

  it('puts a late UTC slot on the next local day east of Greenwich', () => {
    const [, , wednesday] = groupSlotsByDay(['2027-01-12T23:30:00Z'], days, 'Europe/Paris')
    expect(wednesday?.morning).toEqual(['2027-01-12T23:30:00Z'])
  })

  it('puts an early UTC slot on the previous local day in Montréal', () => {
    const [monday] = groupSlotsByDay(['2027-01-12T02:00:00Z'], days, 'America/Toronto')
    expect(monday?.afternoon).toEqual(['2027-01-12T02:00:00Z'])
  })

  it('leaves out slots on days not shown', () => {
    expect(
      groupSlotsByDay(['2027-02-01T10:00:00Z'], days, 'UTC').flatMap((d) => d.morning),
    ).toEqual([])
  })

  it('follows the summer time change in Paris', () => {
    // 28 March 2027: clocks go from 02:00 to 03:00. 09:00 UTC is 10:00 before, 11:00 after.
    expect(localDateHour('2027-03-27T09:00:00Z', 'Europe/Paris')).toEqual({
      date: '2027-03-27',
      hour: 10,
    })
    expect(localDateHour('2027-03-28T09:00:00Z', 'Europe/Paris')).toEqual({
      date: '2027-03-28',
      hour: 11,
    })
    // 10:30 UTC the day after the change is 12:30 local: afternoon, not morning.
    const [day] = groupSlotsByDay(['2027-03-29T10:30:00Z'], ['2027-03-29'], 'Europe/Paris')
    expect(day?.afternoon).toEqual(['2027-03-29T10:30:00Z'])
  })
})
