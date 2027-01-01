import type { MetadataRoute } from 'next'

import { buildSitemap } from '@/data/sitemap'

// Built when a page is requested and kept by the content cache tags, like the pages themselves.
export const dynamic = 'force-dynamic'

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap()
}
