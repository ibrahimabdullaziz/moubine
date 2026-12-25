import { notFound, permanentRedirect, redirect } from 'next/navigation'

import { getRedirect } from '@/data/content'
import { publicPathFromSegments } from '@/i18n/alternates'
import { isLocale } from '@/i18n/locales'

/**
 * Any path without a page (`/xyz`, `/ar/xyz`): an old address that moved goes to its new one
 * (from the `redirects` collection), anything else gets the localized not-found page.
 * `permanentRedirect` answers 308, which search engines treat like 301; plan 28 decides whether
 * redirects move to the proxy for an exact 301.
 */
export default async function CatchAllPage({ params }: PageProps<'/[locale]/[...rest]'>) {
  const { locale, rest } = await params
  if (isLocale(locale)) {
    const found = await getRedirect(publicPathFromSegments(locale, rest))
    if (found) {
      if (found.type === '302') redirect(found.to)
      permanentRedirect(found.to)
    }
  }
  notFound()
}
