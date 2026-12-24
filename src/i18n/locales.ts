/**
 * The three site languages. Safe to import anywhere: server, client, Payload config and scripts.
 * French is the default and lives at the root (`/`); Arabic and English get a prefix.
 */
export const LOCALES = ['fr', 'ar', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'fr'

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

export function directionOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

/**
 * BCP 47 tags for `Intl`. Arabic keeps Latin digits and English uses a 24-hour clock,
 * both as in the approved designs ("الثلاثاء 12 يناير، 17:30").
 */
export const INTL_TAGS: Record<Locale, string> = {
  fr: 'fr-FR',
  ar: 'ar-u-nu-latn',
  en: 'en-GB',
}
