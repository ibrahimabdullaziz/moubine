/**
 * The rules for choosing which lot pays for a lesson, with no database in sight. A lot is a
 * purchase of minutes with an end date; what is left of it is the sum of its ledger lines.
 * Functions here take `now` and never read the clock.
 */
export type LotState = {
  id: string
  /** Minutes left: the sum of the lot's ledger lines. */
  remaining: number
  expiresAt: Date
  status: 'active' | 'expired' | 'refunded'
}

export type PickResult =
  | { ok: true; lotId: string }
  | { ok: false; reason: 'insufficient' | 'expires_before_session' | 'needs_split' }

/**
 * The lot to take `minutes` from for a lesson at `sessionStartsAt`: the one that ends soonest,
 * so minutes are never lost while newer ones sit unused. A lot is usable only if it is active,
 * has not ended yet, ends after the lesson starts, and holds the whole lesson (one booking is
 * paid from one lot). When no single lot can, the reason says why, so the screen can tell the
 * student and the team can merge lots by hand:
 *  - `expires_before_session`: there are enough minutes, but they end before that date;
 *  - `needs_split`: enough minutes in total, spread over several lots;
 *  - `insufficient`: not enough minutes.
 */
export function pickLot(
  lots: readonly LotState[],
  minutes: number,
  sessionStartsAt: Date,
  now: Date,
): PickResult {
  const live = lots.filter(
    (lot) =>
      lot.status === 'active' && lot.remaining > 0 && lot.expiresAt.getTime() > now.getTime(),
  )
  const usable = live
    .filter((lot) => lot.expiresAt.getTime() > sessionStartsAt.getTime())
    .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime() || a.id.localeCompare(b.id))
  const single = usable.find((lot) => lot.remaining >= minutes)
  if (single) return { ok: true, lotId: single.id }

  const sum = (list: readonly LotState[]) => list.reduce((total, lot) => total + lot.remaining, 0)
  if (sum(usable) >= minutes) return { ok: false, reason: 'needs_split' }
  if (sum(live) >= minutes) return { ok: false, reason: 'expires_before_session' }
  return { ok: false, reason: 'insufficient' }
}

/** What can be spent today: minutes left in lots that are active and not over. */
export function availableMinutes(lots: readonly LotState[], now: Date): number {
  return lots
    .filter((lot) => lot.status === 'active' && lot.expiresAt.getTime() > now.getTime())
    .reduce((total, lot) => total + Math.max(0, lot.remaining), 0)
}

export type RefundTarget =
  { kind: 'lot'; lotId: string } | { kind: 'grace'; expiresAt: Date } | { kind: 'none' }

const DAY = 24 * 60 * 60 * 1000

/**
 * Where minutes go back to when a booking is cancelled in time. Into the lot they came from
 * while it is still running. If that lot has ended, the student gets a short-lived lot of
 * `graceDays` from today (default 14, set in the settings) so the cancellation never costs them
 * the minutes. If the lot was refunded in money, nothing goes back: the money already did.
 */
export function refundTarget(
  lot: Pick<LotState, 'id' | 'expiresAt' | 'status'>,
  now: Date,
  graceDays: number,
): RefundTarget {
  if (lot.status === 'refunded') return { kind: 'none' }
  if (lot.status === 'active' && lot.expiresAt.getTime() > now.getTime()) {
    return { kind: 'lot', lotId: lot.id }
  }
  return { kind: 'grace', expiresAt: new Date(now.getTime() + graceDays * DAY) }
}

/** A reason for a manual adjustment is required: at least a few real characters. */
export const isAdjustmentNote = (note: string) => note.trim().length >= 3
