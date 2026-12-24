import createMiddleware from 'next-intl/middleware'

import { routing } from './i18n/routing'

/**
 * Maps public URLs to `app/(site)/[locale]/…`: `/cours` → `/fr/courses`, `/ar/courses` stays,
 * `/fr/cours` redirects to `/cours`. It never redirects by browser language.
 */
export default createMiddleware(routing)

export const config = {
  // Everything except the Payload panel and API, Next internals, and files (anything with a dot).
  matcher: ['/((?!admin(?:/|$)|api(?:/|$)|_next|_vercel|.*\\..*).*)'],
}
