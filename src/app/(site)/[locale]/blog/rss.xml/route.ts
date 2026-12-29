import { notFound } from 'next/navigation'

import { renderBlogFeed } from '@/data/rss'
import { isLocale } from '@/i18n/locales'

export const dynamic = 'force-dynamic'

/** `/ar/blog/rss.xml` and `/en/blog/rss.xml`; the French feed is `/blog/rss.xml`. */
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  return renderBlogFeed(locale)
}
