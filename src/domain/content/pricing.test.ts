import { describe, expect, it } from 'vitest'

import {
  applyCoupon,
  familyDiscountCents,
  hasRealPrice,
  lessonPriceCents,
  priceWithDiscounts,
  type Coupon,
  type CouponContext,
} from './pricing'

const pack = { minutes: 480, lessonMinutes: 60, priceCents: 24000, isPlaceholder: false }

describe('lessonPriceCents', () => {
  it('divides the package price by its lessons', () => {
    expect(lessonPriceCents(pack)).toBe(3000)
  })

  it('rounds up, so it never shows less than what is paid per lesson', () => {
    expect(lessonPriceCents({ ...pack, minutes: 180, priceCents: 10000 })).toBe(3334)
  })

  it('has no price for a starter package, a price of 0, or no lessons', () => {
    expect(lessonPriceCents({ ...pack, isPlaceholder: true })).toBeNull()
    expect(lessonPriceCents({ ...pack, priceCents: 0 })).toBeNull()
    expect(lessonPriceCents({ ...pack, lessonMinutes: 0 })).toBeNull()
    expect(hasRealPrice({ priceCents: 0 })).toBe(false)
  })
})

describe('applyCoupon', () => {
  const now = new Date('2027-03-10T12:00:00Z')
  const context: CouponContext = { now, enabled: true, usedTotal: 0, usedByAccount: 0 }
  const coupon: Coupon = { kind: 'percent', discountValue: 10, active: true }

  it('takes a percentage off, rounded down', () => {
    expect(applyCoupon(coupon, 24999, context)).toEqual({ ok: true, cents: 2499 })
  })

  it('takes a fixed amount, never more than the price', () => {
    expect(applyCoupon({ ...coupon, kind: 'fixed', discountValue: 500 }, 24000, context)).toEqual({
      ok: true,
      cents: 500,
    })
    expect(applyCoupon({ ...coupon, kind: 'fixed', discountValue: 50000 }, 24000, context)).toEqual(
      {
        ok: true,
        cents: 24000,
      },
    )
  })

  it('refuses everything while the setting is off, even an active code', () => {
    expect(applyCoupon(coupon, 24000, { ...context, enabled: false })).toEqual({
      ok: false,
      reason: 'off',
    })
  })

  it('refuses an inactive code', () => {
    expect(applyCoupon({ ...coupon, active: false }, 24000, context)).toEqual({
      ok: false,
      reason: 'inactive',
    })
  })

  it('respects the dates, the end being exclusive', () => {
    const dated = { ...coupon, startsAt: '2027-03-11T00:00:00Z', endsAt: '2027-03-20T00:00:00Z' }
    expect(applyCoupon(dated, 24000, context)).toEqual({ ok: false, reason: 'notStarted' })
    expect(
      applyCoupon(dated, 24000, { ...context, now: new Date('2027-03-15T00:00:00Z') }).ok,
    ).toBe(true)
    expect(
      applyCoupon(dated, 24000, { ...context, now: new Date('2027-03-20T00:00:00Z') }),
    ).toEqual({
      ok: false,
      reason: 'ended',
    })
  })

  it('stops at the maximum uses and at one use per account', () => {
    expect(applyCoupon({ ...coupon, maxUses: 5 }, 24000, { ...context, usedTotal: 5 })).toEqual({
      ok: false,
      reason: 'used',
    })
    expect(applyCoupon({ ...coupon, maxUses: 5 }, 24000, { ...context, usedTotal: 4 }).ok).toBe(
      true,
    )
    expect(
      applyCoupon({ ...coupon, oncePerAccount: true }, 24000, { ...context, usedByAccount: 1 }),
    ).toEqual({ ok: false, reason: 'usedByYou' })
  })
})

describe('familyDiscountCents', () => {
  const rule = { enabled: true, percent: 10, from: 2 }

  it('applies from the set number of students', () => {
    expect(familyDiscountCents(20000, rule, 1)).toBe(0)
    expect(familyDiscountCents(20000, rule, 2)).toBe(2000)
  })

  it('is nothing while off', () => {
    expect(familyDiscountCents(20000, { ...rule, enabled: false }, 3)).toBe(0)
  })
})

describe('priceWithDiscounts', () => {
  it('keeps the original, the discount and the final price in cents', () => {
    expect(priceWithDiscounts(24000, { familyCents: 2400, couponCents: 500 })).toEqual({
      originalCents: 24000,
      discountCents: 2900,
      finalCents: 21100,
    })
  })

  it('never goes below zero', () => {
    expect(priceWithDiscounts(1000, { familyCents: 800, couponCents: 900 })).toEqual({
      originalCents: 1000,
      discountCents: 1000,
      finalCents: 0,
    })
  })
})
