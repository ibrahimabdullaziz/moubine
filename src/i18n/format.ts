import { INTL_TAGS, type Locale } from './locales'

/**
 * Dates, times and prices for display. Values are stored in UTC and in cents; these turn them
 * into the visitor's language and time zone. Every time shown next to an appointment should also
 * show `timeZoneLabel` so nobody misreads the hour.
 */

type DateInput = Date | string | number

function toDate(value: DateInput): Date {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error(`Invalid date: ${String(value)}`)
  return date
}

/** "mardi 12 janvier" / "الثلاثاء 12 يناير" / "Tuesday 12 January". */
export function formatDate(value: DateInput, locale: Locale, timeZone: string): string {
  const parts = new Intl.DateTimeFormat(INTL_TAGS[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone,
  }).formatToParts(toDate(value))
  // Intl writes "الثلاثاء، 12 يناير"; the designs drop the comma after the weekday.
  return parts
    .map((part) =>
      part.type === 'literal' && locale === 'ar' ? part.value.replace('،', '') : part.value,
    )
    .join('')
}

/** "17:30" in every language. */
export function formatTime(value: DateInput, locale: Locale, timeZone: string): string {
  return new Intl.DateTimeFormat(INTL_TAGS[locale], {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(toDate(value))
}

/** "mardi 12 janvier à 17:30" and the equivalent in each language. */
export function formatDateTime(value: DateInput, locale: Locale, timeZone: string): string {
  return new Intl.DateTimeFormat(INTL_TAGS[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(toDate(value))
}

/** The zone's name in the visitor's language, e.g. "heure d’Europe centrale". */
export function timeZoneLabel(
  timeZone: string,
  locale: Locale,
  at: DateInput = Date.now(),
): string {
  const parts = new Intl.DateTimeFormat(INTL_TAGS[locale], {
    timeZone,
    timeZoneName: 'longGeneric',
  }).formatToParts(toDate(at))
  return parts.find((part) => part.type === 'timeZoneName')?.value ?? timeZone
}

/** A price from integer cents: 4500 → "45,00 €" / "45.00 €" / "€45.00". */
export function formatPrice(cents: number, locale: Locale, currency = 'EUR'): string {
  if (!Number.isInteger(cents)) throw new Error(`Price must be integer cents, got ${cents}`)
  return new Intl.NumberFormat(INTL_TAGS[locale], { style: 'currency', currency }).format(
    cents / 100,
  )
}

/** First letter in capitals, for a date that opens a line: "mardi 12 janvier" → "Mardi 12 janvier". */
export function capitalize(text: string, locale: Locale): string {
  return text.charAt(0).toLocaleUpperCase(INTL_TAGS[locale]) + text.slice(1)
}
