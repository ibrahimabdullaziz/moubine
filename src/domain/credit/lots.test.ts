import { describe, expect, it } from 'vitest'

import { availableMinutes, pickLot, refundTarget, type LotState } from './lots'

const now = new Date('2031-03-01T10:00:00Z')
const day = (n: number) => new Date(now.getTime() + n * 86_400_000)
const lot = (
  id: string,
  remaining: number,
  expiresInDays: number,
  status: LotState['status'] = 'active',
): LotState => ({
  id,
  remaining,
  expiresAt: day(expiresInDays),
  status,
})

describe('pickLot', () => {
  it('takes from the lot that ends first', () => {
    const lots = [lot('later', 120, 60), lot('sooner', 120, 20)]
    expect(pickLot(lots, 60, day(5), now)).toEqual({ ok: true, lotId: 'sooner' })
  })

  it('skips a lot that is too small and uses the next one', () => {
    const lots = [lot('small', 30, 10), lot('big', 120, 60)]
    expect(pickLot(lots, 60, day(5), now)).toEqual({ ok: true, lotId: 'big' })
  })

  it('needs the lot to end after the lesson starts', () => {
    const lots = [lot('ends-early', 120, 10), lot('ok', 120, 40)]
    expect(pickLot(lots, 60, day(20), now)).toEqual({ ok: true, lotId: 'ok' })
    expect(pickLot([lot('ends-early', 120, 10)], 60, day(20), now)).toEqual({
      ok: false,
      reason: 'expires_before_session',
    })
  })

  it('never uses an ended, expired or refunded lot', () => {
    expect(pickLot([lot('gone', 120, -1)], 60, day(1), now)).toEqual({
      ok: false,
      reason: 'insufficient',
    })
    expect(pickLot([lot('x', 120, 30, 'expired')], 60, day(1), now)).toEqual({
      ok: false,
      reason: 'insufficient',
    })
    expect(pickLot([lot('x', 120, 30, 'refunded')], 60, day(1), now)).toEqual({
      ok: false,
      reason: 'insufficient',
    })
  })

  it('explains when minutes are spread over several lots', () => {
    const lots = [lot('a', 30, 10), lot('b', 30, 20)]
    expect(pickLot(lots, 60, day(2), now)).toEqual({ ok: false, reason: 'needs_split' })
  })

  it('says insufficient when the total is short, and is steady on ties', () => {
    expect(pickLot([lot('a', 30, 10)], 60, day(2), now)).toEqual({
      ok: false,
      reason: 'insufficient',
    })
    const tie = pickLot([lot('b', 60, 10), lot('a', 60, 10)], 60, day(2), now)
    expect(tie).toEqual({ ok: true, lotId: 'a' })
  })

  it('a lesson exactly when the lot ends is not covered', () => {
    expect(pickLot([lot('a', 60, 10)], 60, day(10), now)).toMatchObject({ ok: false })
  })
})

describe('availableMinutes', () => {
  it('counts only active, running lots', () => {
    const lots = [lot('a', 60, 10), lot('b', 30, -1), lot('c', 90, 5, 'refunded'), lot('d', 15, 3)]
    expect(availableMinutes(lots, now)).toBe(75)
  })
})

describe('refundTarget', () => {
  it('goes back to a running lot', () => {
    expect(refundTarget(lot('a', 0, 10), now, 14)).toEqual({ kind: 'lot', lotId: 'a' })
  })
  it('gives 14 days of grace when the lot has ended', () => {
    expect(refundTarget(lot('a', 0, -2, 'expired'), now, 14)).toEqual({
      kind: 'grace',
      expiresAt: day(14),
    })
    expect(refundTarget(lot('a', 0, -2), now, 7)).toEqual({ kind: 'grace', expiresAt: day(7) })
  })
  it('gives nothing back for a lot refunded in money', () => {
    expect(refundTarget(lot('a', 0, 10, 'refunded'), now, 14)).toEqual({ kind: 'none' })
  })
})
