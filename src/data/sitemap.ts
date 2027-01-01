import type { MetadataRoute } from 'next'

import { sitemapEntry, STATIC_PAGES, type SitemapEntry } from '@/domain/content/sitemap'
import { env } from '@/env'
import type { LocalizedPage } from '@/i18n/alternates'
import { LOCALES, type Locale } from '@/i18n/locales'

import {
  getCourses,
  getCourseSlugs,
  getPosts,
  getPostSlugs,
  getResources,
  getResourceSlugs,
  getSubjects,
  getSubjectSlugs,
  getTeachers,
  hasPublishedPlaceholders,
} from './content'

type Doc = { updatedAt?: string | null; publishedLocales?: readonly string[] | null }

/**
 * Every public page that exists, in each language it is published in, with the date it really
 * changed and its alternates. Lists and filtered lists with a query string are not here (the
 * unfiltered list is), nor private or one-off pages (account, booking, newsletter links).
 * A course, article or resource appears only in the languages it is published in.
 */
export async function buildSitemap(): Promise<MetadataRoute.Sitemap> {
  // While starter content is published every page is `noindex` (the layout): a sitemap must
  // list only pages meant to be indexed, so it stays empty until the client's own content is in.
  if (await hasPublishedPlaceholders()) return []
  const site = env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '')
  const entries: (SitemapEntry | null)[] = []
  const add = (page: LocalizedPage, locale: Locale, doc?: Doc & { date?: string | null }) =>
    entries.push(sitemapEntry(page, locale, site, doc?.date ?? doc?.updatedAt))

  for (const locale of LOCALES) {
    const [subjects, courses, teachers, posts, resources] = await Promise.all([
      getSubjects(locale),
      getCourses(locale),
      getTeachers(locale),
      getPosts(locale, { limit: 1000 }),
      getResources(locale),
    ])

    for (const pathname of STATIC_PAGES) add({ pathname }, locale)
    // With one teacher, the list only redirects to their page (plan 13).
    if (teachers.length > 1) add({ pathname: '/teachers' }, locale)

    for (const teacher of teachers) {
      if (!teacher.slug) continue
      add(
        {
          pathname: '/teachers/[slug]',
          slugs: Object.fromEntries(LOCALES.map((code) => [code, teacher.slug])),
          publishedLocales: teacher.publishedLocales,
        },
        locale,
        teacher,
      )
    }

    for (const subject of subjects) {
      if (!subject.slug) continue
      add(
        {
          pathname: '/courses/[subject]',
          slugs: await getSubjectSlugs(subject.id),
          publishedLocales: subject.publishedLocales,
        },
        locale,
        subject,
      )
    }

    for (const course of courses) {
      const subject = typeof course.subject === 'object' ? course.subject : null
      if (!course.slug || !subject?.slug) continue
      add(
        {
          pathname: '/courses/[subject]/[slug]',
          slugs: await getCourseSlugs(course.id, subject.id),
          publishedLocales: course.publishedLocales,
        },
        locale,
        course,
      )
    }

    for (const post of posts.docs) {
      if (!post.slug) continue
      add(
        {
          pathname: '/blog/[slug]',
          slugs: await getPostSlugs(post.id),
          publishedLocales: post.publishedLocales,
        },
        locale,
        // The date the author chose, else the publication day: a save does not move it.
        { date: post.contentUpdatedAt ?? post.publishedAt ?? post.updatedAt },
      )
    }

    for (const resource of resources) {
      if (!resource.slug) continue
      add(
        {
          pathname: '/resources/[slug]',
          slugs: await getResourceSlugs(resource.id),
          publishedLocales: resource.publishedLocales,
        },
        locale,
        resource,
      )
    }
  }

  return entries.filter((entry): entry is SitemapEntry => entry !== null)
}
