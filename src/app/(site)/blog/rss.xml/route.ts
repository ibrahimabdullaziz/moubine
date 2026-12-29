import { renderBlogFeed } from '@/data/rss'

export const dynamic = 'force-dynamic'

/** The French feed, at the French address without a language prefix. */
export async function GET() {
  return renderBlogFeed('fr')
}
