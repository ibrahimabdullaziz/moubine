import { createNavigation } from 'next-intl/navigation'

import { routing } from './routing'

/** Locale-aware `Link`, `redirect` and `getPathname`: always use these, never `next/link` on the site. */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)
