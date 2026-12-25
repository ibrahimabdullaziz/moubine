import { describe, expect, it } from 'vitest'

import {
  BOOKING_STATUSES,
  canTransition,
  ORDER_STATUSES,
  SESSION_STATUSES,
  STATUS_GRAPHS,
} from './status'

describe('canTransition', () => {
  it('follows the session graph', () => {
    expect(canTransition('session', undefined, 'held')).toBe(true)
    expect(canTransition('session', undefined, 'completed')).toBe(false)
    expect(canTransition('session', 'held', 'scheduled')).toBe(true)
    expect(canTransition('session', 'held', 'expired')).toBe(true)
    expect(canTransition('session', 'scheduled', 'cancelled')).toBe(true)
    expect(canTransition('session', 'held', 'completed')).toBe(false)
    expect(canTransition('session', 'cancelled', 'scheduled')).toBe(false)
    expect(canTransition('session', 'expired', 'held')).toBe(false)
  })

  it('follows the booking graph', () => {
    expect(canTransition('booking', undefined, 'pending')).toBe(true)
    expect(canTransition('booking', undefined, 'attended')).toBe(false)
    expect(canTransition('booking', 'pending', 'cancelled')).toBe(true)
    expect(canTransition('booking', 'confirmed', 'no_show')).toBe(true)
    expect(canTransition('booking', 'pending', 'attended')).toBe(false)
    expect(canTransition('booking', 'cancelled', 'confirmed')).toBe(false)
    expect(canTransition('booking', 'attended', 'cancelled')).toBe(false)
  })

  it('follows the order graph', () => {
    expect(canTransition('order', undefined, 'awaiting_payment')).toBe(true)
    expect(canTransition('order', undefined, 'paid')).toBe(false)
    expect(canTransition('order', 'awaiting_payment', 'paid')).toBe(false)
    expect(canTransition('order', 'under_review', 'paid')).toBe(true)
    expect(canTransition('order', 'paid', 'refunded')).toBe(true)
    expect(canTransition('order', 'paid', 'cancelled')).toBe(false)
    expect(canTransition('order', 'refunded', 'paid')).toBe(false)
  })

  it('lets a record keep its status', () => {
    for (const status of SESSION_STATUSES)
      expect(canTransition('session', status, status)).toBe(true)
  })

  it('knows every status of each machine', () => {
    expect(Object.keys(STATUS_GRAPHS.session.next).sort()).toEqual([...SESSION_STATUSES].sort())
    expect(Object.keys(STATUS_GRAPHS.booking.next).sort()).toEqual([...BOOKING_STATUSES].sort())
    expect(Object.keys(STATUS_GRAPHS.order.next).sort()).toEqual([...ORDER_STATUSES].sort())
  })

  it('refuses an unknown status', () => {
    expect(canTransition('order', 'awaiting_payment', 'shipped')).toBe(false)
    expect(canTransition('order', 'shipped', 'paid')).toBe(false)
  })
})
