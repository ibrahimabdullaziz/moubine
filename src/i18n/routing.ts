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
    '/courses/[subject]': {
      fr: '/cours/[subject]',
      ar: '/courses/[subject]',
      en: '/courses/[subject]',
    },
    '/courses/[subject]/[slug]': {
      fr: '/cours/[subject]/[slug]',
      ar: '/courses/[subject]/[slug]',
      en: '/courses/[subject]/[slug]',
    },
    '/teachers': { fr: '/enseignants', ar: '/teachers', en: '/teachers' },
    '/teachers/[slug]': {
      fr: '/enseignants/[slug]',
      ar: '/teachers/[slug]',
      en: '/teachers/[slug]',
    },
    '/resources': { fr: '/ressources', ar: '/resources', en: '/resources' },
    '/resources/[slug]': {
      fr: '/ressources/[slug]',
      ar: '/resources/[slug]',
      en: '/resources/[slug]',
    },
    '/pricing': { fr: '/tarifs', ar: '/pricing', en: '/pricing' },
    '/about': { fr: '/a-propos', ar: '/about', en: '/about' },
    '/book': { fr: '/reserver', ar: '/book', en: '/book' },
    '/book/confirm': { fr: '/reserver/confirmation', ar: '/book/confirm', en: '/book/confirm' },
    '/blog': '/blog',
    // Pages opened from the links in the newsletter e-mails: never indexed.
    '/newsletter/confirm': '/newsletter/confirm',
    '/newsletter/unsubscribe': '/newsletter/unsubscribe',
    '/blog/[slug]': '/blog/[slug]',
    '/account': { fr: '/compte', ar: '/account', en: '/account' },
    // The account pages (plan 17): dynamic, never indexed.
    '/account/login': { fr: '/compte/connexion', ar: '/account/login', en: '/account/login' },
    '/account/register': {
      fr: '/compte/inscription',
      ar: '/account/register',
      en: '/account/register',
    },
    '/account/forgot': {
      fr: '/compte/mot-de-passe-oublie',
      ar: '/account/forgot',
      en: '/account/forgot',
    },
    '/account/reset': {
      fr: '/compte/nouveau-mot-de-passe',
      ar: '/account/reset',
      en: '/account/reset',
    },
    '/account/verify': {
      fr: '/compte/verification',
      ar: '/account/verify',
      en: '/account/verify',
    },
    '/account/settings': {
      fr: '/compte/reglages',
      ar: '/account/settings',
      en: '/account/settings',
    },
    '/account/orders/new': {
      fr: '/compte/commandes/nouvelle',
      ar: '/account/orders/new',
      en: '/account/orders/new',
    },
    '/account/orders/[number]': {
      fr: '/compte/commandes/[number]',
      ar: '/account/orders/[number]',
      en: '/account/orders/[number]',
    },
    '/account/orders/[number]/receipt': {
      fr: '/compte/commandes/[number]/recu',
      ar: '/account/orders/[number]/receipt',
      en: '/account/orders/[number]/receipt',
    },
    // Linked from every footer; the pages themselves come in plan 15.
    '/contact': '/contact',
    '/legal-notice': { fr: '/mentions-legales', ar: '/legal-notice', en: '/legal-notice' },
    '/terms': { fr: '/conditions-de-vente', ar: '/terms', en: '/terms' },
    '/privacy': { fr: '/confidentialite', ar: '/privacy', en: '/privacy' },
    // Internal page showing the design system; a 404 in production.
    '/design': '/design',
    // Pages built from blocks in the admin panel (`pages` collection), at the root of each language.
    '/[slug]': '/[slug]',
  },
})

export type AppPathname = keyof typeof routing.pathnames
