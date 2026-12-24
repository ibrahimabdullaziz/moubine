/**
 * How long until a session starts, in the largest unit that reads naturally: minutes under an
 * hour (rounded up, never "0 minutes"), hours under a day, then days (rounded down, so
 * "dans 1 heure" never means 1 h 59).
 * `live` while the session runs, `past` after it. `now` is passed in: nothing reads the clock.
 */
export type Countdown =
  | { kind: 'until'; unit: 'minute' | 'hour' | 'day'; value: number }
  | { kind: 'live' }
  | { kind: 'past' }

const MINUTE = 60_000

export function countdown(start: Date, now: Date, durationMinutes: number): Countdown {
  const diff = start.getTime() - now.getTime()
  if (diff <= 0) {
    return now.getTime() < start.getTime() + durationMinutes * MINUTE
      ? { kind: 'live' }
      : { kind: 'past' }
  }
  const minutes = Math.ceil(diff / MINUTE)
  if (minutes < 60) return { kind: 'until', unit: 'minute', value: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { kind: 'until', unit: 'hour', value: hours }
  return { kind: 'until', unit: 'day', value: Math.floor(hours / 24) }
}
