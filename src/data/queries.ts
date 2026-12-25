import type { CollectionSlug, Payload, Where } from 'payload'

import { siteRead } from '@/i18n/payload'
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales'

/**
 * The public site's Payload queries, without Next's cache so tests can run them. Pages never call
 * these directly: they use the cached readers in ./content.ts.
 *
 * Every read is in one language with no fallback, and filtered to content published in it.
 * Outside draft mode the collection's access rules apply as for an anonymous visitor (drafts and
 * testimonials without consent stay hidden even if a filter here were wrong). In draft mode
 * (a staff preview, see /api/preview) the latest draft is read.
 */
export type ReadOptions = { draft?: boolean }

function base(locale: Locale, { draft = false }: ReadOptions) {
  return { ...siteRead(locale), draft, overrideAccess: draft }
}

function publishedIn(locale: Locale, ...extra: Where[]): Where {
  return { and: [{ publishedLocales: { in: [locale] } }, ...extra] }
}

async function findOne<S extends CollectionSlug>(
  payload: Payload,
  collection: S,
  locale: Locale,
  where: Where,
  options: ReadOptions & { depth?: number },
) {
  const { docs } = await payload.find({
    collection,
    ...base(locale, options),
    depth: options.depth ?? 1,
    where: publishedIn(locale, where),
    limit: 1,
    pagination: false,
  })
  return docs[0] ?? null
}

export function listSubjects(payload: Payload, locale: Locale, options: ReadOptions = {}) {
  return payload
    .find({
      collection: 'subjects',
      ...base(locale, options),
      depth: 0,
      where: publishedIn(locale),
      sort: 'order',
      pagination: false,
    })
    .then((result) => result.docs)
}

export function findSubject(
  payload: Payload,
  locale: Locale,
  slug: string,
  options: ReadOptions = {},
) {
  return findOne(payload, 'subjects', locale, { slug: { equals: slug } }, { ...options, depth: 0 })
}

const NOT_ARCHIVED: Where = { archived: { not_equals: true } }

export function listCourses(
  payload: Payload,
  locale: Locale,
  filter: { subject?: string; audience?: string } = {},
  options: ReadOptions = {},
) {
  const extra: Where[] = [NOT_ARCHIVED]
  if (filter.subject) extra.push({ subject: { equals: filter.subject } })
  if (filter.audience) extra.push({ audience: { equals: filter.audience } })
  return payload
    .find({
      collection: 'courses',
      ...base(locale, options),
      depth: 1,
      where: publishedIn(locale, ...extra),
      sort: 'order',
      pagination: false,
    })
    .then((result) => result.docs)
}

export function findCourse(
  payload: Payload,
  locale: Locale,
  slug: string,
  options: ReadOptions = {},
) {
  return findOne(
    payload,
    'courses',
    locale,
    { and: [{ slug: { equals: slug } }, NOT_ARCHIVED] },
    options,
  )
}

const ACTIVE: Where = { active: { equals: true } }

export function listTeachers(payload: Payload, locale: Locale, options: ReadOptions = {}) {
  return payload
    .find({
      collection: 'teachers',
      ...base(locale, options),
      depth: 1,
      where: publishedIn(locale, ACTIVE),
      sort: 'name',
      pagination: false,
    })
    .then((result) => result.docs)
}

export function findTeacher(
  payload: Payload,
  locale: Locale,
  slug: string,
  options: ReadOptions = {},
) {
  return findOne(
    payload,
    'teachers',
    locale,
    { and: [{ slug: { equals: slug } }, ACTIVE] },
    options,
  )
}

export function listPackages(payload: Payload, locale: Locale, options: ReadOptions = {}) {
  return payload
    .find({
      collection: 'packages',
      ...base(locale, options),
      depth: 0,
      where: publishedIn(locale, ACTIVE),
      sort: 'order',
      pagination: false,
    })
    .then((result) => result.docs)
}

export const POSTS_PER_PAGE = 12

export function listPosts(
  payload: Payload,
  locale: Locale,
  { page = 1, category }: { page?: number; category?: string } = {},
  options: ReadOptions = {},
) {
  return payload.find({
    collection: 'posts',
    ...base(locale, options),
    depth: 1,
    where: publishedIn(locale, ...(category ? [{ category: { equals: category } }] : [])),
    sort: '-publishedAt',
    limit: POSTS_PER_PAGE,
    page,
  })
}

export function findPost(
  payload: Payload,
  locale: Locale,
  slug: string,
  options: ReadOptions = {},
) {
  return findOne(payload, 'posts', locale, { slug: { equals: slug } }, options)
}

/** Only public resources are served for now (plan 16). */
const PUBLIC_RESOURCE: Where = { access: { equals: 'public' } }

export function listResources(payload: Payload, locale: Locale, options: ReadOptions = {}) {
  return payload
    .find({
      collection: 'resources',
      ...base(locale, options),
      depth: 1,
      where: publishedIn(locale, PUBLIC_RESOURCE),
      sort: '-createdAt',
      pagination: false,
    })
    .then((result) => result.docs)
}

export function findResource(
  payload: Payload,
  locale: Locale,
  slug: string,
  options: ReadOptions = {},
) {
  return findOne(
    payload,
    'resources',
    locale,
    { and: [{ slug: { equals: slug } }, PUBLIC_RESOURCE] },
    options,
  )
}

export function listFaqs(
  payload: Payload,
  locale: Locale,
  { topic }: { topic?: string } = {},
  options: ReadOptions = {},
) {
  return payload
    .find({
      collection: 'faqs',
      ...base(locale, options),
      depth: 0,
      where: publishedIn(locale, ...(topic ? [{ topic: { equals: topic } }] : [])),
      sort: 'order',
      pagination: false,
    })
    .then((result) => result.docs)
}

/** Testimonials with recorded consent only: the filter and the access rule both enforce it. */
export function listTestimonials(payload: Payload, locale: Locale, options: ReadOptions = {}) {
  return payload
    .find({
      collection: 'testimonials',
      ...base(locale, options),
      depth: 0,
      where: publishedIn(locale, { consentConfirmed: { equals: true } }),
      sort: '-createdAt',
      pagination: false,
    })
    .then((result) => result.docs)
}

export function findPage(
  payload: Payload,
  locale: Locale,
  slug: string,
  options: ReadOptions = {},
) {
  return findOne(payload, 'pages', locale, { slug: { equals: slug } }, { ...options, depth: 2 })
}

/**
 * The 28 letters in order. English shows the French transliteration and articulation until an
 * English text is written: the one place the site falls back, as the letters ring always did.
 */
export async function listLetters(payload: Payload, locale: Locale) {
  const { docs } = await payload.find({
    collection: 'letters',
    locale,
    fallbackLocale: locale === 'en' ? DEFAULT_LOCALE : false,
    depth: 0,
    sort: 'order',
    pagination: false,
    overrideAccess: false,
  })
  return docs
}

/** The redirect for an exact public path, if any. */
export async function findRedirect(payload: Payload, path: string) {
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { from: { equals: path } },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: false,
  })
  return docs[0] ?? null
}
