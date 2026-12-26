import { DEFAULT_LOCALE, LOCALES, type Locale } from './locales'
import { routing, type AppPathname } from './routing'

/**
 * One page seen in every language: which languages it exists in, and its slug in each.
 * Static pages pass only `pathname`. Content pages pass the slugs and `publishedLocales` from Payload.
 */
export type LocalizedPage = {
  pathname: AppPathname
  /**
   * The page's slug per language, for a pathname with a `[slug]` segment; with several segments,
   * each by name: `{ fr: { subject: 'coran', slug: 'tajwid' } }`.
   */
  slugs?: Partial<Record<Locale, string | Record<string, string> | null | undefined>>
  /** Languages the content is ready in. Omitted means every language (static pages). */
  publishedLocales?: readonly string[] | null
}

const DYNAMIC_SEGMENT = /\[[^\]]+\]/
const DYNAMIC_SEGMENTS = /\[([^\]]+)\]/g

/**
 * The public path of an internal pathname in one language: `/courses/[subject]` + ar + quran →
 * `/ar/courses/quran`. A pathname with several segments takes them by name:
 * `localizedPath('/courses/[subject]/[slug]', 'fr', { subject: 'coran', slug: 'tajwid' })`.
 */
export function localizedPath(
  pathname: AppPathname,
  locale: Locale,
  slug?: string | Record<string, string>,
): string {
  const entry = routing.pathnames[pathname]
  const template = typeof entry === 'string' ? entry : entry[locale]
  const path = template.replace(DYNAMIC_SEGMENTS, (_, name: string) => {
    const value = typeof slug === 'string' ? slug : slug?.[name]
    if (!value) throw new Error(`localizedPath: "${pathname}" needs a slug for [${name}]`)
    return encodeURIComponent(value)
  })
  if (locale === DEFAULT_LOCALE) return path
  return path === '/' ? `/${locale}` : `/${locale}${path}`
}

/**
 * The public path a visitor typed, from the internal segments a catch-all page receives after
 * the proxy's rewrite: fr + ['courses', 'coran', 'tajwid'] → `/cours/coran/tajwid`. Segments
 * matching no route keep their own spelling.
 */
export function publicPathFromSegments(locale: Locale, segments: readonly string[]): string {
  for (const pathname of PATHNAMES_BY_SPECIFICITY) {
    const parts = pathname.split('/').filter(Boolean)
    if (parts.length !== segments.length || parts.length === 0) continue
    const params: Record<string, string> = {}
    const matches = parts.every((part, index) => {
      const name = /^\[([^\]]+)\]$/.exec(part)?.[1]
      if (name) params[name] = segments[index]!
      return Boolean(name) || part === segments[index]
    })
    if (matches) return localizedPath(pathname, locale, params)
  }
  const path = '/' + segments.map(encodeURIComponent).join('/')
  return locale === DEFAULT_LOCALE ? path : `/${locale}${path}`
}

/** Pathnames with more fixed segments first, so `/courses` wins over the root `/[slug]`. */
const PATHNAMES_BY_SPECIFICITY = [...(Object.keys(routing.pathnames) as AppPathname[])].sort(
  (a, b) => staticParts(b) - staticParts(a),
)

function staticParts(pathname: string): number {
  return pathname.split('/').filter((part) => part && !DYNAMIC_SEGMENT.test(part)).length
}

/** The closest static page above a pathname:`/courses/[slug]` → `/courses`, `/pricing` → `/`. */
export function parentPathname(pathname: AppPathname): AppPathname {
  let path: string = pathname
  while (path !== '/') {
    path = path.slice(0, path.lastIndexOf('/')) || '/'
    if (path in routing.pathnames && !DYNAMIC_SEGMENT.test(path)) return path as AppPathname
  }
  return '/'
}

/** Languages the page really exists in: published and, for a content page, with a slug. */
export function availableLocales(page: LocalizedPage): Locale[] {
  const needsSlug = DYNAMIC_SEGMENT.test(page.pathname)
  return LOCALES.filter(
    (locale) =>
      (page.publishedLocales == null || page.publishedLocales.includes(locale)) &&
      (!needsSlug || Boolean(page.slugs?.[locale])),
  )
}

/**
 * Where the language switcher sends each language: the same page in that language, or, when the
 * page is not translated, the closest page above it.
 */
export function switcherLinks(page: LocalizedPage): Record<Locale, string> {
  const available = availableLocales(page)
  const parent = parentPathname(page.pathname)
  return Object.fromEntries(
    LOCALES.map((locale) => [
      locale,
      available.includes(locale)
        ? localizedPath(page.pathname, locale, page.slugs?.[locale] ?? undefined)
        : localizedPath(parent, locale),
    ]),
  ) as Record<Locale, string>
}

/**
 * hreflang links for the page's metadata (`alternates.languages`): only languages it exists in,
 * plus `x-default` on French, or on the first language when French is missing.
 */
export function hreflangLinks(page: LocalizedPage, siteUrl: string): Record<string, string> {
  const available = availableLocales(page)
  const links: Record<string, string> = {}
  for (const locale of available) {
    links[locale] =
      siteUrl + localizedPath(page.pathname, locale, page.slugs?.[locale] ?? undefined)
  }
  const fallback = available.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : available[0]
  if (fallback) links['x-default'] = links[fallback]!
  return links
}
