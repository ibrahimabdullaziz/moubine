/**
 * The readable number of a booking or an order: `MB-2027-000123`. Bookings and orders draw from
 * one database sequence, so a number written in a WhatsApp message points at exactly one record.
 */
export const PUBLIC_NUMBER_PATTERN = /^MB-\d{4}-\d{6,}$/

export function formatPublicNumber(year: number, sequence: number): string {
  if (!Number.isInteger(year) || !Number.isInteger(sequence) || sequence < 1) {
    throw new Error(`formatPublicNumber: invalid year ${year} or sequence ${sequence}`)
  }
  return `MB-${year}-${String(sequence).padStart(6, '0')}`
}

/** The year printed in the number: the year in Paris when the record is made. */
export function publicNumberYear(now: Date): number {
  return Number(
    new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Paris' }).format(now),
  )
}
