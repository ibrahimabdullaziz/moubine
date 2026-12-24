/**
 * Arithmetic of the letters ring. The ring keeps a running count of steps turned (`turn`), not
 * the index of the letter on top, so going from the last letter back to the first is one step
 * forward and never a full turn backwards.
 */

/** The index on top after `turn` steps, in 0..count-1. */
export function indexAt(turn: number, count: number): number {
  return ((turn % count) + count) % count
}

/**
 * Signed number of steps from index `from` to index `to` along the shorter way round: positive
 * goes forward in the alphabet. Exactly half way round goes forward.
 */
export function shortestSteps(from: number, to: number, count: number): number {
  const forward = indexAt(to - from, count)
  return forward > count / 2 ? forward - count : forward
}

/** Steps for a horizontal swipe of `dx` pixels: none under the threshold, at most `max`. */
export function swipeSteps(dx: number, dy: number, { threshold = 40, perStep = 70, max = 7 } = {}) {
  const distance = Math.abs(dx)
  if (distance < threshold || distance < Math.abs(dy) * 1.5) return 0
  const steps = Math.min(max, Math.max(1, Math.round(distance / perStep)))
  return dx > 0 ? steps : -steps
}
