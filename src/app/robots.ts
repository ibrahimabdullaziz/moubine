import type { MetadataRoute } from 'next'

import { env } from '@/env'

/** The search engines and answer engines the site wants to be read by (names from each company). */
const SEARCH_BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'Claude-SearchBot']

// The panel and the API have nothing to index. Private pages are not listed here: they are
// `noindex`, which a search engine only sees if it is allowed to fetch the page.
const BLOCKED = ['/admin', '/api/']

export default function robots(): MetadataRoute.Robots {
  const site = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: BLOCKED },
      // A named group replaces the `*` one for that bot, so it repeats the rules.
      { userAgent: SEARCH_BOTS, allow: '/', disallow: BLOCKED },
    ],
    sitemap: `${site}/sitemap.xml`,
  }
}
