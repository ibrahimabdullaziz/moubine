import type { AppPathname } from '@/i18n/routing'

/** The sections every header links to, in the design's order. */
export const NAV_SECTIONS = [
  ['courses', '/courses'],
  ['teacher', '/teachers'],
  ['pricing', '/pricing'],
  ['blog', '/blog'],
] as const satisfies readonly (readonly [string, AppPathname])[]

export type NavSection = (typeof NAV_SECTIONS)[number][0]

export type NavItem = {
  label: string
  /** The section's page; "Enseignant" goes straight to the one teacher's page (plan 13). */
  href:
    (typeof NAV_SECTIONS)[number][1] | { pathname: '/teachers/[slug]'; params: { slug: string } }
  key: string
  /**
   * `page` on the section's own page, `true` on a page under it (`/courses/[subject]`). Read by
   * screen readers only: the design gives the current section no look of its own.
   */
  current?: 'page' | 'true'
}

export function currentIn(pathname: AppPathname, section: AppPathname): NavItem['current'] {
  if (pathname === section) return 'page'
  return pathname.startsWith(`${section}/`) ? 'true' : undefined
}
