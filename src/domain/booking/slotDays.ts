/**
 * Groups free slots (UTC instants) by calendar day in the visitor's time zone, for the slot
 * picker. A slot at 23:30 UTC belongs to the next day in Paris: the day is always the local one.
 * Pure: the list of days to show comes from the caller, nothing reads the clock here.
 */
export type SlotDay = {
  /** Local calendar date, YYYY-MM-DD. */
  date: string
  morning: string[]
  afternoon: string[]
}

const partsCache = new Map<string, Intl.DateTimeFormat>()

function formatter(timeZone: string): Intl.DateTimeFormat {
  let format = partsCache.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
    partsCache.set(timeZone, format)
  }
  return format
}

/** Local date and hour of an instant in a time zone. */
export function localDateHour(instant: string, timeZone: string): { date: string; hour: number } {
  const parts = Object.fromEntries(
    formatter(timeZone)
      .formatToParts(new Date(instant))
      .map((part) => [part.type, part.value]),
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

/**
 * One entry per requested day, in the order given, even when it has no slot (shown as full).
 * Slots on days not requested are left out. Morning is before 12:00 local time.
 */
export function groupSlotsByDay(slots: string[], days: string[], timeZone: string): SlotDay[] {
  const byDate = new Map<string, SlotDay>(
    days.map((date) => [date, { date, morning: [], afternoon: [] }]),
  )
  for (const slot of [...slots].sort()) {
    const { date, hour } = localDateHour(slot, timeZone)
    const day = byDate.get(date)
    if (!day) continue
    ;(hour < 12 ? day.morning : day.afternoon).push(slot)
  }
  return [...byDate.values()]
}
