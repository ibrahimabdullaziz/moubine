import type { Payload, PayloadRequest } from 'payload'

import { keepRequestLocale } from '@/hooks/sameLocale'
import { localizedPath } from '@/i18n/alternates'
import type { Locale } from '@/i18n/locales'
import type { AppPathname } from '@/i18n/routing'

/** The page each public collection is shown on. A course sits under its subject. */
export const CONTENT_ROUTES = {
  subjects: '/courses/[subject]',
  courses: '/courses/[subject]/[slug]',
  teachers: '/teachers/[slug]',
  posts: '/blog/[slug]',
  resources: '/resources/[slug]',
  pages: '/[slug]',
} as const satisfies Record<string, AppPathname>

export type RoutedCollection = keyof typeof CONTENT_ROUTES

export function isRoutedCollection(slug: string): slug is RoutedCollection {
  return slug in CONTENT_ROUTES
}

type Doc = { slug?: string | null; subject?: unknown }

function slugOf(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined
}

/** The subject's slug in `locale`, from a populated subject or by reading it. */
async function subjectSlug(
  payload: Payload,
  subject: unknown,
  locale: Locale,
  req?: PayloadRequest,
): Promise<string | undefined> {
  if (!subject) return undefined
  if (typeof subject === 'object' && 'slug' in subject && typeof subject.slug === 'string') {
    // Populated in the same language the document was read in.
    return subject.slug || undefined
  }
  const id = typeof subject === 'object' && 'id' in subject ? subject.id : subject
  if (typeof id !== 'string') return undefined
  const read = (own?: PayloadRequest) =>
    payload.findByID({
      collection: 'subjects',
      id,
      locale,
      fallbackLocale: false,
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
      req: own,
    })
  const found = req ? await keepRequestLocale(req, read) : await read()
  return slugOf(found?.slug)
}

/** The path of a course from its subject's slug and its own. */
export function coursePath(locale: Locale, subject: string, slug: string): string {
  return localizedPath(CONTENT_ROUTES.courses, locale, { subject, slug })
}

/**
 * The public path of a document in one language, or null when it has no slug there yet.
 * `doc` must be read in that language.
 */
export async function contentPath(
  payload: Payload,
  collection: RoutedCollection,
  doc: Doc,
  locale: Locale,
  req?: PayloadRequest,
): Promise<string | null> {
  const slug = slugOf(doc.slug)
  if (!slug) return null
  if (collection === 'courses') {
    const subject = await subjectSlug(payload, doc.subject, locale, req)
    return subject ? coursePath(locale, subject, slug) : null
  }
  return localizedPath(CONTENT_ROUTES[collection], locale, slug)
}
