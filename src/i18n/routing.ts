import { defineRouting } from 'next-intl/routing'

import { DEFAULT_LOCALE, LOCALES } from './locales'

/**
 * Public URLs per language. Keys are the internal paths (the folders under `app/(site)/[locale]`),
 * values the path each language shows. Arabic URLs stay in Latin letters so they copy and share cleanly.
 * Dynamic segments hold the slug of the content in that language, which comes from Payload.
 */
export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  // The URL alone picks the language: no redirect from the browser language or a cookie.
  localeDetection: false,
  localeCookie: false,
  // hreflang links are built per page from `publishedLocales`, not for every path.
  alternateLinks: false,
  pathnames: {
    '/': '/',
    '/courses': { fr: '/cours', ar: '/courses', en: '/courses' },
    '/courses/[slug]': { fr: '/cours/[slug]', ar: '/courses/[slug]', en: '/courses/[slug]' },
    '/pricing': { fr: '/tarifs', ar: '/pricing', en: '/pricing' },
    '/book': { fr: '/reserver', ar: '/book', en: '/book' },
    '/blog': '/blog',
    '/blog/[slug]': '/blog/[slug]',
    '/account': { fr: '/compte', ar: '/account', en: '/account' },
    // Internal page showing the design system; a 404 in production.
    '/design': '/design',
  },
})

export type AppPathname = keyof typeof routing.pathnames
