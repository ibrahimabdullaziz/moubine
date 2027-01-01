import { describe, expect, it } from 'vitest'

import { historyKey } from './history'

describe('historyKey', () => {
  it('names each reason, and the direction of an adjustment', () => {
    expect(historyKey({ reason: 'booking', deltaMinutes: -60 })).toBe('booking')
    expect(historyKey({ reason: 'cancel_refund', deltaMinutes: 60 })).toBe('cancel_refund')
    expect(historyKey({ reason: 'adjustment', deltaMinutes: 15 })).toBe('adjustment_plus')
    expect(historyKey({ reason: 'adjustment', deltaMinutes: -15 })).toBe('adjustment_minus')
  })
})
