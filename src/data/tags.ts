import type { Locale } from '@/i18n/locales'

/**
 * Cache tags shared by the readers in src/data and the revalidation hooks: one tag per collection
 * and language, so editing the Arabic title of a course refreshes Arabic pages only.
 */
export function contentTag(collection: string, locale: Locale): string {
  return `${collection}:${locale}`
}

/** Collections read without a language (redirects). */
export function globalTag(collection: string): string {
  return collection
}
