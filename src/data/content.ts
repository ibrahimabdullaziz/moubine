import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { draftMode } from 'next/headers'
import { getPayload, type Payload } from 'payload'
import { cache } from 'react'

import { LOCALES, type Locale } from '@/i18n/locales'
import { siteRead } from '@/i18n/payload'

import type { Letter } from './letters'
import { countPlaceholders, PUBLIC_PLACEHOLDER_COLLECTIONS } from './placeholders'
import * as q from './queries'
import { contentTag, globalTag } from './tags'

/**
 * Cached readers for the public site: the only way pages and components reach Payload content.
 * Each read is tagged with every collection it shows (a course shows its subject, cover and FAQs),
 * so the afterChange hooks refresh exactly the pages that changed, in the language that changed.
 * In draft mode (a staff preview) nothing is cached and drafts are read.
 */

async function isDraft(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled
  } catch {
    // Outside a request (build-time params, scripts): never a preview.
    return false
  }
}

const payloadClient = cache(() => getPayload({ config }))

/** Collections each reader shows, beyond its own. */
const SHOWS = {
  subjects: ['subjects'],
  courses: ['courses', 'subjects', 'media', 'faqs', 'resources'],
  teachers: ['teachers', 'subjects', 'media'],
  packages: ['packages'],
  posts: ['posts', 'teachers', 'media', 'courses'],
  resources: ['resources', 'subjects', 'documents'],
  faqs: ['faqs'],
  testimonials: ['testimonials'],
  pages: ['pages', 'media', 'faqs', 'courses', 'subjects'],
  letters: ['letters'],
} as const

function reader<Args extends unknown[], Result>(
  name: keyof typeof SHOWS,
  read: (payload: Payload, locale: Locale, args: Args, options: q.ReadOptions) => Promise<Result>,
) {
  return async (locale: Locale, ...args: Args): Promise<Result> => {
    const payload = await payloadClient()
    if (await isDraft()) return read(payload, locale, args, { draft: true })
    const tags = SHOWS[name].map((collection) => contentTag(collection, locale))
    // English letters fall back to French (see listLetters): a French edit refreshes them too.
    if (name === 'letters' && locale === 'en') tags.push(contentTag('letters', 'fr'))
    return unstable_cache(
      () => read(payload, locale, args, {}),
      [name, locale, JSON.stringify(args)],
      {
        tags,
      },
    )()
  }
}

export const getSubjects = reader('subjects', (p, l, _: [], o) => q.listSubjects(p, l, o))
export const getSubject = reader('subjects', (p, l, [slug]: [string], o) =>
  q.findSubject(p, l, slug, o),
)

export const getCourses = reader(
  'courses',
  (p, l, [filter]: [Parameters<typeof q.listCourses>[2]?], o) => q.listCourses(p, l, filter, o),
)
export const getCourse = reader('courses', (p, l, [slug]: [string], o) =>
  q.findCourse(p, l, slug, o),
)
export const getArchivedCourse = reader('courses', (p, l, [slug]: [string], o) =>
  q.findArchivedCourse(p, l, slug, o),
)
/**
 * Slugs in every language, for hreflang links and the language switcher. A slug edit in any
 * language must refresh them, so they carry the tags of every language.
 */
function allLanguages<Args extends unknown[], Result>(
  name: string,
  collections: readonly string[],
  read: (payload: Payload, ...args: Args) => Promise<Result>,
) {
  return async (...args: Args): Promise<Result> => {
    const payload = await payloadClient()
    if (await isDraft()) return read(payload, ...args)
    const tags = collections.flatMap((collection) =>
      LOCALES.map((locale) => contentTag(collection, locale)),
    )
    return unstable_cache(() => read(payload, ...args), [name, JSON.stringify(args)], { tags })()
  }
}

export const getCourseSlugs = allLanguages(
  'course-slugs',
  ['courses', 'subjects'],
  q.findCourseSlugs,
)
export const getSubjectSlugs = allLanguages('subject-slugs', ['subjects'], q.findSubjectSlugs)

export const getPostSlugs = allLanguages('post-slugs', ['posts'], q.findPostSlugs)
export const getResourceSlugs = allLanguages('resource-slugs', ['resources'], q.findResourceSlugs)

export const getTeachers = reader('teachers', (p, l, _: [], o) => q.listTeachers(p, l, o))
export const getTeacher = reader('teachers', (p, l, [slug]: [string], o) =>
  q.findTeacher(p, l, slug, o),
)

export const getPackages = reader('packages', (p, l, _: [], o) => q.listPackages(p, l, o))

export const getPosts = reader('posts', (p, l, [filter]: [Parameters<typeof q.listPosts>[2]?], o) =>
  q.listPosts(p, l, filter, o),
)
export const getPost = reader('posts', (p, l, [slug]: [string], o) => q.findPost(p, l, slug, o))

export const getResources = reader('resources', (p, l, _: [], o) => q.listResources(p, l, o))
export const getResource = reader('resources', (p, l, [slug]: [string], o) =>
  q.findResource(p, l, slug, o),
)

export const getFaqs = reader('faqs', (p, l, [filter]: [Parameters<typeof q.listFaqs>[2]?], o) =>
  q.listFaqs(p, l, filter, o),
)

export const getTestimonials = reader('testimonials', (p, l, _: [], o) =>
  q.listTestimonials(p, l, o),
)

export const getPage = reader('pages', (p, l, [slug]: [string], o) => q.findPage(p, l, slug, o))

export const getLetters = reader('letters', (p, l) => q.listLetters(p, l))

/** The letters as the ring shows them. */
/** The home page texts in one language (plan 11). Empty fields stay empty: no French fallback. */
export async function getHome(locale: Locale) {
  const payload = await payloadClient()
  const read = () => payload.findGlobal({ slug: 'home', ...siteRead(locale), depth: 0 })
  if (await isDraft()) return read()
  return unstable_cache(read, ['home', locale], { tags: [contentTag('home', locale)] })()
}

/** The "À propos" page texts in one language (plan 13). Empty fields stay empty, like the home's. */
export async function getAbout(locale: Locale) {
  const payload = await payloadClient()
  const read = () => payload.findGlobal({ slug: 'about', ...siteRead(locale), depth: 0 })
  if (await isDraft()) return read()
  return unstable_cache(read, ['about', locale], { tags: [contentTag('about', locale)] })()
}

/** The pricing page texts in one language (plan 14); the prices come from the packages. */
export async function getPricing(locale: Locale) {
  const payload = await payloadClient()
  const read = () => payload.findGlobal({ slug: 'pricing', ...siteRead(locale), depth: 0 })
  if (await isDraft()) return read()
  return unstable_cache(read, ['pricing', locale], { tags: [contentTag('pricing', locale)] })()
}

export async function getLegal(locale: Locale) {
  const payload = await payloadClient()
  const read = () => payload.findGlobal({ slug: 'legal', ...siteRead(locale), depth: 0 })
  if (await isDraft()) return read()
  return unstable_cache(read, ['legal', locale], { tags: [contentTag('legal', locale)] })()
}

export async function getRingLetters(locale: Locale): Promise<Letter[]> {
  const letters = await getLetters(locale)
  return letters.map((letter) => ({
    order: letter.order,
    letter: letter.glyph,
    name: letter.name,
    articulation: letter.articulation ?? '',
  }))
}

/** The redirect for a public path; not language-specific, tagged `redirects`. */
export async function getRedirect(path: string) {
  const payload = await payloadClient()
  return unstable_cache(() => q.findRedirect(payload, path), ['redirect', path], {
    tags: [globalTag('redirects')],
  })()
}

/**
 * True while starter content is published anywhere on the site: every page is then `noindex`,
 * so a search engine never stores a sample course or a "[Teacher name]".
 */
export async function hasPublishedPlaceholders(): Promise<boolean> {
  const payload = await payloadClient()
  const tags = PUBLIC_PLACEHOLDER_COLLECTIONS.flatMap((collection) =>
    LOCALES.map((locale) => contentTag(collection, locale)),
  )
  return unstable_cache(
    async () => {
      const counts = await countPlaceholders(payload, { published: true })
      return Object.values(counts).some((count) => count > 0)
    },
    ['published-placeholders'],
    { tags },
  )()
}
