import { lessonsIn } from './coursePage'

/**
 * Prices as the pricing page and, later, the order compute them (plan 14). Money is integer
 * cents everywhere; every discount is rounded down, so the visitor never pays less than the
 * rules say and never sees a fraction of a cent. Pure functions: `now` and the usage counts
 * come as arguments.
 */
type PricedPackage = {
  minutes: number
  lessonMinutes: number
  priceCents: number
  isPlaceholder?: boolean | null
}

/** True while the client has not set a real price (a starter package, or a price of 0). */
export const hasRealPrice = (pack: Pick<PricedPackage, 'priceCents' | 'isPlaceholder'>) =>
  !pack.isPlaceholder && pack.priceCents > 0

/**
 * The price of one lesson of a package, rounded up like the course page's "dès X € la séance":
 * never less than what the visitor will pay per lesson. Null without a real price.
 */
export function lessonPriceCents(pack: PricedPackage): number | null {
  const lessons = lessonsIn(pack)
  if (!hasRealPrice(pack) || lessons <= 0) return null
  return Math.ceil(pack.priceCents / lessons)
}

export type Coupon = {
  kind: 'percent' | 'fixed'
  discountValue: number
  active: boolean
  startsAt?: string | Date | null
  endsAt?: string | Date | null
  maxUses?: number | null
  oncePerAccount?: boolean | null
}

export type CouponRefusal = 'off' | 'inactive' | 'notStarted' | 'ended' | 'used' | 'usedByYou'

export type CouponContext = {
  now: Date
  /** The `couponsEnabled` setting: off by default, nothing is accepted without it. */
  enabled: boolean
  /** Orders already using this code, and by this account. */
  usedTotal: number
  usedByAccount: number
}

/** What a code takes off `subtotalCents`, or why it is refused. */
export function applyCoupon(
  coupon: Coupon,
  subtotalCents: number,
  context: CouponContext,
): { ok: true; cents: number } | { ok: false; reason: CouponRefusal } {
  if (!context.enabled) return { ok: false, reason: 'off' }
  if (!coupon.active) return { ok: false, reason: 'inactive' }
  const { now } = context
  if (coupon.startsAt && now < new Date(coupon.startsAt)) return { ok: false, reason: 'notStarted' }
  if (coupon.endsAt && now >= new Date(coupon.endsAt)) return { ok: false, reason: 'ended' }
  if (coupon.maxUses != null && context.usedTotal >= coupon.maxUses)
    return { ok: false, reason: 'used' }
  if (coupon.oncePerAccount && context.usedByAccount > 0) return { ok: false, reason: 'usedByYou' }
  const raw =
    coupon.kind === 'percent'
      ? Math.floor((subtotalCents * coupon.discountValue) / 100)
      : coupon.discountValue
  return { ok: true, cents: Math.max(0, Math.min(raw, subtotalCents)) }
}

export type FamilyDiscount = { enabled: boolean; percent: number; from: number }

/** The family discount on `subtotalCents` for `students` from one family; 0 when off. */
export function familyDiscountCents(
  subtotalCents: number,
  rule: FamilyDiscount,
  students: number,
): number {
  if (!rule.enabled || rule.percent < 1 || students < rule.from) return 0
  return Math.min(subtotalCents, Math.floor((subtotalCents * rule.percent) / 100))
}

/** Original, discount and final: what an order keeps. The family discount first, then the code. */
export function priceWithDiscounts(
  originalCents: number,
  discounts: { familyCents?: number; couponCents?: number },
): { originalCents: number; discountCents: number; finalCents: number } {
  const family = Math.min(originalCents, discounts.familyCents ?? 0)
  const coupon = Math.min(originalCents - family, discounts.couponCents ?? 0)
  const discountCents = family + coupon
  return { originalCents, discountCents, finalCents: originalCents - discountCents }
}
