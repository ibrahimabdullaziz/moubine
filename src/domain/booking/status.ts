/**
 * The allowed life of a session, a booking and an order. Every status change goes through
 * `canTransition`, wherever it comes from (admin panel, server action, worker): a change outside
 * these graphs is refused by the collection hooks.
 *
 * session:  held -> scheduled -> completed
 *           held -> expired
 *           scheduled -> cancelled
 * booking:  pending -> confirmed -> attended | no_show
 *           pending | confirmed -> cancelled
 * order:    awaiting_payment -> under_review -> paid
 *           awaiting_payment | under_review -> cancelled
 *           paid -> refunded
 */

export const SESSION_STATUSES = ['held', 'scheduled', 'completed', 'expired', 'cancelled'] as const
export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'attended',
  'no_show',
  'cancelled',
] as const
export const ORDER_STATUSES = [
  'awaiting_payment',
  'under_review',
  'paid',
  'cancelled',
  'refunded',
] as const

export type SessionStatus = (typeof SESSION_STATUSES)[number]
export type BookingStatus = (typeof BOOKING_STATUSES)[number]
export type OrderStatus = (typeof ORDER_STATUSES)[number]

type Graph<S extends string> = { initial: readonly S[]; next: Record<S, readonly S[]> }

export const STATUS_GRAPHS = {
  session: {
    // `scheduled` directly: a session the team adds by hand, or a group's planned dates.
    initial: ['held', 'scheduled'],
    next: {
      held: ['scheduled', 'expired'],
      scheduled: ['completed', 'cancelled'],
      completed: [],
      expired: [],
      cancelled: [],
    },
  } satisfies Graph<SessionStatus>,
  booking: {
    // `confirmed` directly: a booking the team records for a customer.
    initial: ['pending', 'confirmed'],
    next: {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['attended', 'no_show', 'cancelled'],
      attended: [],
      no_show: [],
      cancelled: [],
    },
  } satisfies Graph<BookingStatus>,
  order: {
    initial: ['awaiting_payment'],
    next: {
      awaiting_payment: ['under_review', 'cancelled'],
      under_review: ['paid', 'cancelled'],
      paid: ['refunded'],
      cancelled: [],
      refunded: [],
    },
  } satisfies Graph<OrderStatus>,
} as const

export type StatusMachine = keyof typeof STATUS_GRAPHS

/**
 * True when `to` may follow `from` (`from` undefined: a new record). Staying on the same status
 * is always allowed, so saving other fields never trips the check.
 */
export function canTransition(
  machine: StatusMachine,
  from: string | null | undefined,
  to: string,
): boolean {
  const graph = STATUS_GRAPHS[machine] as Graph<string>
  if (from == null) return graph.initial.includes(to)
  if (from === to) return true
  return graph.next[from]?.includes(to) ?? false
}

/** Statuses that still hold the teacher's time (the overlap constraint counts these). */
export const SESSION_HOLDS_TIME: readonly SessionStatus[] = ['held', 'scheduled', 'completed']
