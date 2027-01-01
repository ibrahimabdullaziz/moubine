import {
  availableLocales,
  hreflangLinks,
  localizedPath,
  type LocalizedPage,
} from '@/i18n/alternates'
import type { Locale } from '@/i18n/locales'

export type SitemapEntry = {
  url: string
  lastModified?: Date
  alternates: { languages: Record<string, string> }
}

/** Pages that exist in every language and are not content: listed once per language. */
export const STATIC_PAGES = [
  '/',
  '/courses',
  '/pricing',
  '/about',
  '/contact',
  '/legal-notice',
  '/terms',
  '/privacy',
  '/blog',
  '/resources',
] as const satisfies readonly LocalizedPage['pathname'][]

/**
 * One sitemap line for a page in one language: its own address, the date it really changed, and
 * its address in every language it exists in (each line lists them all, itself included, as
 * search engines ask). A page not published in this language gets no line.
 */
export function sitemapEntry(
  page: LocalizedPage,
  locale: Locale,
  siteUrl: string,
  lastModified?: string | null,
): SitemapEntry | null {
  if (!availableLocales(page).includes(locale)) return null
  const date = lastModified ? new Date(lastModified) : undefined
  return {
    url: siteUrl + localizedPath(page.pathname, locale, page.slugs?.[locale] ?? undefined),
    ...(date && !Number.isNaN(date.getTime()) && { lastModified: date }),
    alternates: { languages: hreflangLinks(page, siteUrl) },
  }
}
