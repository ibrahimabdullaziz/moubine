import { isE164, normalizePhone } from './contact'

/**
 * Country codes offered next to a phone field: the countries the institute's students come
 * from first. Anyone else types their number with its own +.
 */
export const PHONE_COUNTRIES = [
  ['FR', '33'],
  ['BE', '32'],
  ['CH', '41'],
  ['LU', '352'],
  ['CA', '1'],
  ['MA', '212'],
  ['DZ', '213'],
  ['TN', '216'],
  ['SN', '221'],
  ['CI', '225'],
  ['GB', '44'],
  ['DE', '49'],
  ['NL', '31'],
  ['EG', '20'],
  ['SA', '966'],
  ['AE', '971'],
] as const

export type PhoneCountry = (typeof PHONE_COUNTRIES)[number][0]

export function dialCode(country: PhoneCountry): string {
  return PHONE_COUNTRIES.find(([code]) => code === country)?.[1] ?? ''
}

/**
 * The full E.164 number from the selected country and what the visitor typed, or null when it
 * cannot be one. A number typed with + (or 00) keeps its own code. The leading 0 of a national
 * number ("06 12 34 56 78") is dropped, as people write it at home.
 */
export function toE164(country: PhoneCountry, typed: string): string | null {
  const cleaned = normalizePhone(typed)
  if (!cleaned) return null
  const full = cleaned.startsWith('+')
    ? cleaned
    : cleaned.startsWith('00')
      ? `+${cleaned.slice(2)}`
      : `+${dialCode(country)}${cleaned.replace(/^0/, '')}`
  return isE164(full) ? full : null
}

/** Back from E.164 to the country and the national part, to fill the field again. */
export function splitE164(
  value: string | undefined,
): { country: PhoneCountry; national: string } | null {
  if (!value || !isE164(value)) return null
  // Longest code first, so +352 is not read as +35.
  const match = [...PHONE_COUNTRIES]
    .sort((a, b) => b[1].length - a[1].length)
    .find(([, dial]) => value.startsWith(`+${dial}`))
  return match ? { country: match[0], national: value.slice(match[1].length + 1) } : null
}
