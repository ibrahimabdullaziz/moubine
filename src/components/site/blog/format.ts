import type { Locale } from '@/i18n/locales'

/** A day in the reader's language, as an editor wrote it (no time, no zone shift). */
export function formatDay(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(value),
  )
}

/** The address of a language's RSS feed (a file, so outside the routes next-intl rewrites). */
export function rssPath(locale: Locale): string {
  return locale === 'fr' ? '/blog/rss.xml' : `/${locale}/blog/rss.xml`
}
