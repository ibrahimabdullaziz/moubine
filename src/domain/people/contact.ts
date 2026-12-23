// E.164: a plus sign, a country code that does not start with 0, then up to 15 digits in total.
const E164 = /^\+[1-9]\d{6,14}$/

export function isE164(value: string): boolean {
  return E164.test(value)
}

/** Strips the spaces, dots, dashes and brackets people type, keeping the leading plus. */
export function normalizePhone(value: string): string {
  return value.trim().replace(/[\s.\-()]/g, '')
}

export function isTimeZone(value: string): boolean {
  if (!value.includes('/') && value !== 'UTC') return false
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}
