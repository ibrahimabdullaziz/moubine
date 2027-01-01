import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { formatDay } from '@/components/site/blog/format'
import { CourseRelated } from '@/components/site/courses/CourseRelated'
import { filled } from '@/components/site/home/text'
import { NewsletterSection } from '@/components/site/newsletter/NewsletterSection'
import { hasRichText, RichText } from '@/components/site/RichText'
import { JsonLd } from '@/components/site/seo/JsonLd'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { teacherHref } from '@/components/site/teachers/links'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getCourses, getPost, getPosts, getPostSlugs, getRedirect } from '@/data/content'
import { blogQuery, headingsOf, revisedOn } from '@/domain/content/blog'
import { blogPosting } from '@/domain/content/schema'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { isLocale, type Locale } from '@/i18n/locales'
import { getPathname } from '@/i18n/navigation'
import type { Media, Post, Teacher } from '@/payload-types'

type Params = PageProps<'/[locale]/blog/[slug]'>['params']

/** Every published article of this language, built ahead; a new one renders on its first visit. */
export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  const { docs } = await getPosts(params.locale, { limit: 100 })
  return docs.flatMap((post) => (post.slug ? [{ slug: post.slug }] : []))
}

/** The article of this address; an old slug follows its redirect, anything else is a 404. */
async function loadPost(params: Params): Promise<{ post: Post; locale: Locale }> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const post = await getPost(locale, slug)
  if (post) return { post, locale }
  const found = await getRedirect(localizedPath('/blog/[slug]', locale, slug))
  if (found) {
    if (found.type === '302') redirect(found.to)
    permanentRedirect(found.to)
  }
  notFound()
}

async function localizedPage(post: Post): Promise<LocalizedPage> {
  return {
    pathname: '/blog/[slug]',
    slugs: await getPostSlugs(post.id),
    publishedLocales: post.publishedLocales,
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { post, locale } = await loadPost(params)
  const t = await getTranslations('Blog.post')
  return {
    title: filled(post.seo?.title, t('metaTitle', { title: post.title })),
    description: filled(post.seo?.description, post.excerpt),
    alternates: {
      canonical: localizedPath('/blog/[slug]', locale, post.slug!),
      languages: hreflangLinks(await localizedPage(post), env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

function person(value: Post['author'] | Post['reviewer']): Teacher | null {
  return value && typeof value === 'object' ? value : null
}

/**
 * An article (plan 16, Article.html): the topic, the title and who wrote and reviewed it with the
 * dates, the cover, then the table of contents beside the text, which starts with the short
 * answer; and the invitation to book. The update date is the one the author chose, never the
 * date of the last save. Related courses and articles follow. Everything is in the HTML.
 * Static; a new article renders on the first visit.
 */
export default async function PostPage({ params }: { params: Params }) {
  const { post, locale } = await loadPost(params)
  const t = await getTranslations('Blog')
  const shell = await getTranslations('Shell')
  const [courses, siblings, page] = await Promise.all([
    getCourses(locale),
    getPosts(locale, { category: post.category, limit: 4 }),
    localizedPage(post),
  ])
  const author = person(post.author)
  const reviewer = person(post.reviewer)
  const cover = post.cover && typeof post.cover === 'object' ? (post.cover as Media) : null
  const headings = hasRichText(post.body) ? headingsOf(post.body) : []
  const revised = revisedOn(post.publishedAt, post.contentUpdatedAt)

  const chosen = new Set(
    (post.relatedCourses ?? []).map((course) => (typeof course === 'object' ? course.id : course)),
  )
  const related = courses.filter((course) => chosen.has(course.id))
  const relatedCourses = (related.length ? related : courses).slice(0, 2)
  const more = siblings.docs.filter((other) => other.id !== post.id && other.slug).slice(0, 2)

  const site = env.NEXT_PUBLIC_SITE_URL
  const personRef = (who: Teacher | null) =>
    who
      ? {
          name: who.name,
          url: teacherHref(who)
            ? site + getPathname({ href: teacherHref(who)!, locale })
            : undefined,
        }
      : null

  return (
    <SiteShell page={page} tone="light">
      <JsonLd
        data={blogPosting({
          siteUrl: site,
          url: site + localizedPath('/blog/[slug]', locale, post.slug!),
          locale,
          title: post.title,
          description: post.excerpt,
          imageUrl: cover?.url ? site + cover.url : null,
          publishedAt: post.publishedAt,
          modifiedAt: revised ?? post.publishedAt,
          author: personRef(author),
          reviewer: personRef(reviewer),
        })}
      />
      <header className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(32px,4vw,56px)]">
        <Breadcrumb
          items={[{ label: t('title'), href: '/blog' }, { label: post.title }]}
          className="mb-[clamp(24px,3vw,40px)]"
        />
        <div className="mx-auto flex max-w-[44em] flex-col items-center gap-5 text-center">
          <Link href={{ pathname: '/blog', query: blogQuery({ category: post.category }, locale) }}>
            {t(`categories.${post.category}`)}
          </Link>
          <h1 className="font-display text-[clamp(34px,4.6vw,62px)] leading-[1.12] font-normal text-balance ar:leading-[1.35]">
            {post.title}
          </h1>
          <p className="text-muted">
            {author &&
              t.rich('post.by', {
                name: author.name,
                author: (chunks) => {
                  const href = teacherHref(author)
                  return href ? <Link href={href}>{chunks}</Link> : chunks
                },
              })}
            {reviewer && <>, {t('post.reviewedBy', { reviewer: reviewer.name })}</>}
          </p>
          <p className="text-base text-muted">
            {post.publishedAt && t('post.published', { date: formatDay(post.publishedAt, locale) })}
            {revised && ` · ${t('post.updated', { date: formatDay(revised, locale) })}`}
          </p>
        </div>
      </header>

      {cover?.url && cover.width && cover.height && (
        <div className="mx-auto max-w-[1248px] px-page pb-[clamp(32px,4vw,56px)]">
          <Image
            src={cover.url}
            alt={cover.alt ?? ''}
            width={cover.width}
            height={cover.height}
            sizes="(min-width: 1280px) 1248px, 100vw"
            priority
            className="h-auto max-h-[480px] w-full rounded-panel object-cover"
          />
        </div>
      )}

      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-16 gap-y-10 px-page pb-section">
        <aside className="min-w-0 flex-[1_1_240px] self-start lg:sticky lg:top-24 lg:max-w-[340px]">
          <nav aria-label={t('post.toc')} className="border-t-2 border-green pt-5">
            <p className="mb-4 font-display text-xl">{t('post.toc')}</p>
            <ol className="flex flex-col gap-2.5">
              <li>
                <a href="#short-answer" className="underline underline-offset-4">
                  {t('post.answer')}
                </a>
              </li>
              {headings.map((heading) => (
                <li key={heading.id} className={heading.level === 3 ? 'ps-4' : undefined}>
                  <a href={`#${heading.id}`} className="underline underline-offset-4">
                    {heading.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 flex-[3_1_480px]">
          <section
            id="short-answer"
            aria-label={t('post.answer')}
            className="scroll-mt-24 rounded-panel bg-gold-pale p-7 text-lg font-medium"
          >
            <p>{post.excerpt}</p>
          </section>
          {hasRichText(post.body) && (
            <RichText data={post.body} locale={locale} className="mt-10" />
          )}

          <aside className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-panel bg-green-deep p-7 text-paper">
            <p className="max-w-[16em] font-display text-[26px] leading-[1.3] ar:leading-[1.5]">
              {t('post.ctaTitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <ButtonLink
                href="/book"
                tone="dark"
                data-main-action
                {...track('book', { location: 'article' })}
              >
                {shell('book')}
              </ButtonLink>
              <WhatsAppLink
                tone="dark"
                message={t.raw('post.askMessage') as string}
                data={{ title: post.title }}
                tracking={track('whatsapp', { location: 'article-end' })}
              >
                {t('post.ask')}
              </WhatsAppLink>
            </div>
          </aside>
        </article>
      </div>

      <CourseRelated courses={relatedCourses} posts={more} tone="white" />
      <NewsletterSection idPrefix="post-newsletter" />
    </SiteShell>
  )
}
