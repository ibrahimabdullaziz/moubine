import type { ReactNode } from 'react'

import { LocaleSuggestion } from '@/components/site/LocaleSuggestion'
import type { LocalizedPage } from '@/i18n/alternates'

import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'
import { StickyBooking } from './StickyBooking'

/**
 * The frame of every public page: the language suggestion, the header, the page's own content
 * in <main id="main"> (the skip link's target, in the layout), and the footer.
 *
 * Rendered by each page, not by the layout: the header and footer link to this very page in the
 * other languages, which only the page knows (its slug in each language, `publishedLocales`).
 *
 *   <SiteShell page={page} tone="dark">…sections…</SiteShell>
 *
 * `tone` is the colour of the page's first section, under the header. `stickyBooking` adds the
 * small-screen booking bar of course pages.
 */
export function SiteShell({
  page,
  tone,
  stickyBooking = false,
  suggestion = true,
  children,
}: {
  page: LocalizedPage
  tone: 'light' | 'dark'
  stickyBooking?: boolean
  /** Off on error pages, which are the same whatever the visitor's language. */
  suggestion?: boolean
  children: ReactNode
}) {
  return (
    <>
      {suggestion && <LocaleSuggestion page={page} />}
      <SiteHeader page={page} tone={tone} stickyBooking={stickyBooking} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <SiteFooter page={page} />
      {stickyBooking && <StickyBooking />}
    </>
  )
}
