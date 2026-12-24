import type { Locale } from './locales'

/**
 * Options for every Payload read on the public site: the requested language only. A field that is
 * not translated comes back empty instead of in French, so a page never mixes languages.
 * Example: `payload.find({ collection: 'courses', ...siteRead(locale), where })`.
 */
export function siteRead(locale: Locale) {
  return { locale, fallbackLocale: false } as const
}
