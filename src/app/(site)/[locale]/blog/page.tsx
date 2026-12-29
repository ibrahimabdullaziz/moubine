import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { BlogFilters } from '@/components/site/blog/BlogFilters'
import { formatDay, rssPath } from '@/components/site/blog/format'
import { Pager } from '@/components/site/blog/Pager'
import { PostCard } from '@/components/site/Cards'
import { NewsletterSection } from '@/components/site/newsletter/NewsletterSection'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { EmptyState } from '@/components/site/States'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getPosts } from '@/data/content'
import { blogQuery, parseCategory, parsePage } from '@/domain/content/blog'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/blog' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata({
  searchParams,
}: PageProps<'/[locale]/blog'>): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Blog')
  const params = await searchParams
  // A topic is the same blog for search engines; each numbered page of the whole list has its own.
  const number = parseCategory(params, locale) ? 1 : parsePage(params)
  const query = number > 1 ? `?page=${number}` : ''
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical: `${localizedPath('/blog', locale)}${query}`,
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
      types: { 'application/rss+xml': rssPath(locale) },
    },
  }
}

/**
 * The blog (plan 16): the articles of this language, newest first, 12 to a page, with the topics
 * as filters and numbered pages as real links. No screen in the design: the rows are the course
 * rows with the topic above the title. It reads `searchParams` (topic and page), so it renders on
 * each request from the tagged cache, like the course list. An article in one language never
 * shows in the others.
 */
export default async function BlogPage({ searchParams }: PageProps<'/[locale]/blog'>) {
  const locale = await pageLocale()
  const params = await searchParams
  const category = parseCategory(params, locale)
  const number = parsePage(params)
  const t = await getTranslations('Blog')
  const shell = await getTranslations('Shell')
  const result = await getPosts(locale, { category, page: number })
  const posts = result.docs.filter((post) => post.slug)

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(32px,4vw,56px)]">
        <Breadcrumb items={[{ label: t('title') }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {t('title')}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">{t('lead')}</p>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <BlogFilters current={category} locale={locale} />
          <a
            href={rssPath(locale)}
            type="application/rss+xml"
            className="underline underline-offset-4"
          >
            {t('rss')}
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-[1248px] px-page pb-section">
        {posts.length ? (
          <>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-x-16">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  href={{ pathname: '/blog/[slug]', params: { slug: post.slug! } }}
                  topic={t(`categories.${post.category}`)}
                  title={post.title}
                  excerpt={post.excerpt}
                  date={post.publishedAt ? formatDay(post.publishedAt, locale) : undefined}
                  headingLevel={2}
                />
              ))}
            </div>
            <Pager
              page={result.page ?? 1}
              total={result.totalPages}
              category={category}
              locale={locale}
            />
          </>
        ) : (
          <EmptyState
            title={t('empty.title')}
            text={t('empty.text')}
            action={
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <ButtonLink href="/book" data-main-action>
                  {shell('book')}
                </ButtonLink>
                {(category || number > 1) && (
                  <Link href={{ pathname: '/blog', query: blogQuery({}, locale) }}>
                    {t('empty.reset')}
                  </Link>
                )}
              </div>
            }
          />
        )}
      </section>
      <NewsletterSection idPrefix="blog-newsletter" />
    </SiteShell>
  )
}
