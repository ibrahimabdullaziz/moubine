/**
 * The free times of one teacher (plan 18). A pure function: it reads neither the database nor
 * the clock, everything comes in as arguments, so every case (summer time, a student in another
 * country, a day off) is a plain test.
 *
 * The teacher's hours are wall-clock times in the teacher's own time zone ("Monday 18:00 in
 * Cairo"). Each date is turned into UTC on its own, with that date's offset, so summer time
 * moves the hour in UTC and never the hour the teacher works. Nothing adds a fixed number of
 * hours. Times are shown in the student's zone by the screen, not here.
 */

export const WEEKDAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
export type Weekday = (typeof WEEKDAY_KEYS)[number]

export type AvailabilityRule = {
  weekday: Weekday
  /** "17:00". */
  startTime: string
  /** "20:00", or "24:00" for the end of the day. A range past midnight is two rules. */
  endTime: string
  /** Local dates "2027-01-04", both ends included. */
  validFrom?: string | null
  validTo?: string | null
}

export type AvailabilityException = {
  /** Local date "2027-03-14", in the teacher's zone. */
  date: string
  /** `off` takes hours away (all day when there is no range), `extra` adds hours. */
  type: 'off' | 'extra'
  startTime?: string | null
  endTime?: string | null
}

/** A session already in the teacher's diary; `blockedUntil` is its end plus the rest time. */
export type Busy = { startsAt: Date; blockedUntil: Date }

export type Slot = { startsAt: Date; endsAt: Date }

export type SlotInput = {
  rules: readonly AvailabilityRule[]
  exceptions: readonly AvailabilityException[]
  busy: readonly Busy[]
  /** The teacher's zone, "Africa/Cairo". */
  teacherTimeZone: string
  /** Slots start in [from, to). */
  from: Date
  to: Date
  now: Date
  lessonMinutes: number
  bufferMinutes: number
  stepMinutes: number
  minNoticeHours: number
}

const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatter(timeZone: string): Intl.DateTimeFormat {
  let format = formatters.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hourCycle: 'h23',
    })
    formatters.set(timeZone, format)
  }
  return format
}

/** The zone's wall clock at an instant, read as if it were UTC. */
function wallClockMs(instant: number, timeZone: string): number {
  const parts: Record<string, number> = {}
  for (const part of formatter(timeZone).formatToParts(new Date(instant))) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value)
  }
  return Date.UTC(
    parts.year!,
    parts.month! - 1,
    parts.day!,
    parts.hour!,
    parts.minute!,
    parts.second!,
  )
}

/** How far the zone is ahead of UTC at an instant, in ms. */
function offsetMs(instant: number, timeZone: string): number {
  return wallClockMs(instant - (instant % 1000), timeZone) - (instant - (instant % 1000))
}

/**
 * The UTC instant of a wall-clock time on a date in a zone. When summer time makes the time not
 * exist (02:30 on the night the clocks go forward) it moves ahead by the missing hour; when it
 * exists twice (the night they go back) it takes the first one.
 */
export function zonedTimeToUtc(date: string, time: string, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number]
  const [hour, minute] = time.split(':').map(Number) as [number, number]
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  // The offsets on both sides of any change within a day of this time.
  const before = offsetMs(wall - DAY, timeZone)
  const after = offsetMs(wall + DAY, timeZone)
  const candidates = [...new Set([before, after])]
    .map((offset) => wall - offset)
    .filter((instant) => wallClockMs(instant, timeZone) === wall)
    .sort((a, b) => a - b)
  return new Date(candidates[0] ?? wall - before)
}

/** The local date "YYYY-MM-DD" of an instant in a zone. */
export function localDate(instant: Date, timeZone: string): string {
  return new Date(wallClockMs(instant.getTime(), timeZone)).toISOString().slice(0, 10)
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)
}

function weekdayOf(date: string): Weekday {
  return WEEKDAY_KEYS[new Date(`${date}T00:00:00Z`).getUTCDay()]!
}

type Interval = { start: number; end: number }

/** The hours of a local date as UTC intervals, after the day's exceptions. */
function windowsOn(
  date: string,
  rules: readonly AvailabilityRule[],
  exceptions: readonly AvailabilityException[],
  timeZone: string,
): Interval[] {
  const toInterval = (startTime: string, endTime: string): Interval => ({
    start: zonedTimeToUtc(date, startTime, timeZone).getTime(),
    end:
      endTime === '24:00'
        ? zonedTimeToUtc(addDays(date, 1), '00:00', timeZone).getTime()
        : zonedTimeToUtc(date, endTime, timeZone).getTime(),
  })

  const weekday = weekdayOf(date)
  let windows = rules
    .filter(
      (rule) =>
        rule.weekday === weekday &&
        (!rule.validFrom || rule.validFrom <= date) &&
        (!rule.validTo || date <= rule.validTo),
    )
    .map((rule) => toInterval(rule.startTime, rule.endTime))

  const today = exceptions.filter((exception) => exception.date === date)
  for (const exception of today) {
    if (exception.type !== 'off') continue
    if (!exception.startTime || !exception.endTime) {
      windows = []
      continue
    }
    const off = toInterval(exception.startTime, exception.endTime)
    windows = windows.flatMap((window) => {
      if (off.end <= window.start || off.start >= window.end) return [window]
      const kept: Interval[] = []
      if (window.start < off.start) kept.push({ start: window.start, end: off.start })
      if (off.end < window.end) kept.push({ start: off.end, end: window.end })
      return kept
    })
  }
  for (const exception of today) {
    if (exception.type === 'extra' && exception.startTime && exception.endTime) {
      windows.push(toInterval(exception.startTime, exception.endTime))
    }
  }
  return windows.filter((window) => window.end > window.start)
}

/**
 * Every start time a student can book, oldest first, in UTC. A time is offered when the lesson
 * fits inside one of the teacher's hours, it is far enough from `now`, and neither the lesson nor
 * the rest time after it meets a session already in the diary.
 */
export function computeSlots(input: SlotInput): Slot[] {
  const { teacherTimeZone: timeZone, lessonMinutes, bufferMinutes, stepMinutes } = input
  if (lessonMinutes <= 0 || stepMinutes <= 0) return []

  const earliest = Math.max(
    input.from.getTime(),
    input.now.getTime() + input.minNoticeHours * 60 * MINUTE,
  )
  const latest = input.to.getTime()
  if (earliest >= latest) return []

  const lesson = lessonMinutes * MINUTE
  const blocked = (bufferMinutes + lessonMinutes) * MINUTE
  const busy = input.busy.map((session) => ({
    start: session.startsAt.getTime(),
    end: session.blockedUntil.getTime(),
  }))

  // One day either side, because a local day starts and ends at a different UTC time.
  const firstDate = addDays(localDate(new Date(earliest), timeZone), -1)
  const lastDate = addDays(localDate(new Date(latest), timeZone), 1)

  const starts = new Set<number>()
  for (let date = firstDate; date <= lastDate; date = addDays(date, 1)) {
    for (const window of windowsOn(date, input.rules, input.exceptions, timeZone)) {
      for (let start = window.start; start + lesson <= window.end; start += stepMinutes * MINUTE) {
        if (start < earliest || start >= latest) continue
        if (busy.some((other) => other.start < start + blocked && other.end > start)) continue
        starts.add(start)
      }
    }
  }
  return [...starts]
    .sort((a, b) => a - b)
    .map((start) => ({ startsAt: new Date(start), endsAt: new Date(start + lesson) }))
}
