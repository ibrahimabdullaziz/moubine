import { getTranslations } from 'next-intl/server'

import { buildRss } from '@/domain/content/blog'
import { env } from '@/env'
import { localizedPath } from '@/i18n/alternates'
import type { Locale } from '@/i18n/locales'

import { getPosts } from './content'

const FEED_ITEMS = 30

/** The RSS feed of one language: its newest published articles, with the short answer. */
export async function renderBlogFeed(locale: Locale): Promise<Response> {
  const t = await getTranslations({ locale, namespace: 'Blog' })
  const site = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const { docs } = await getPosts(locale, { limit: FEED_ITEMS })
  const xml = buildRss({
    title: t('rssTitle'),
    description: t('metaDescription'),
    url: `${site}${localizedPath('/blog', locale)}`,
    selfUrl: `${site}${locale === 'fr' ? '' : `/${locale}`}/blog/rss.xml`,
    language: locale,
    items: docs.flatMap((post) =>
      post.slug
        ? [
            {
              title: post.title,
              url: `${site}${localizedPath('/blog/[slug]', locale, post.slug)}`,
              summary: post.excerpt,
              publishedAt: post.publishedAt ?? null,
            },
          ]
        : [],
    ),
  })
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600',
    },
  })
}
