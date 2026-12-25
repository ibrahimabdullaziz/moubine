import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, PayloadRequest } from 'payload'

import { contentPath, coursePath, type RoutedCollection } from '@/data/contentPath'
import { isPublishedIn } from '@/fields/publishedLocales'
import { isLocale, LOCALES, type Locale } from '@/i18n/locales'

import { keepRequestLocale } from './sameLocale'

type Doc = {
  publishedLocales?: readonly string[] | null
  _status?: string | null
  slug?: string | null
}

/** Visitors could reach this document in `locale`: published there, and not a draft. */
export function isLive(doc: Doc | undefined, locale: Locale): boolean {
  if (!doc || !doc.slug) return false
  if (doc._status !== undefined && doc._status !== 'published') return false
  return isPublishedIn(doc, locale)
}

/**
 * Records `from` → `to` as a permanent redirect, without chains or loops: older redirects that
 * pointed at `from` now point at `to`, and a redirect away from `to` is removed (the slug was
 * changed back). Runs in the request's transaction.
 */
export async function addRedirect(req: PayloadRequest, from: string, to: string): Promise<void> {
  if (from === to) return
  const { payload } = req
  await keepRequestLocale(req, async (own) => {
    const base = { collection: 'redirects' as const, overrideAccess: true, req: own }
    await payload.delete({ ...base, where: { from: { equals: to } } })
    await payload.update({ ...base, where: { to: { equals: from } }, data: { to } })
    const existing = await payload.find({ ...base, where: { from: { equals: from } }, limit: 1 })
    if (existing.docs[0]) {
      await payload.update({ ...base, id: existing.docs[0].id, data: { to, type: '301' } })
    } else {
      await payload.create({ ...base, data: { from, to, type: '301' } })
    }
  })
}

const liveKey = (collection: string, id: unknown) => `liveBefore:${collection}:${String(id)}`

/**
 * With drafts, `previousDoc` at publish time is the last saved draft, which may already carry the
 * new slug ("save draft", then "publish"). Before a publish, this reads the version visitors see
 * now (draft saves never change it) so the redirect compares the right addresses.
 */
export function rememberLiveDoc(collection: RoutedCollection): CollectionBeforeChangeHook {
  return async ({ context, data, operation, originalDoc, req, collection: config }) => {
    if (operation !== 'update' || !config.versions?.drafts || !originalDoc?.id) return data
    if (data._status !== 'published') return data
    context[liveKey(collection, originalDoc.id)] = await keepRequestLocale(req, (own) =>
      req.payload.findByID({
        collection,
        id: originalDoc.id,
        locale: req.locale,
        draft: false,
        depth: 0,
        overrideAccess: true,
        disableErrors: true,
        req: own,
      }),
    )
    return data
  }
}

/**
 * When a live document's address changes, the old one redirects to the new one. A localized slug
 * is checked in the language being edited; a shared slug (teachers) in every published language.
 * Collections with drafts also need `rememberLiveDoc` before the change.
 */
export function redirectOnSlugChange(collection: RoutedCollection): CollectionAfterChangeHook {
  return async ({ context, doc, operation, req, collection: config, ...args }) => {
    if (operation !== 'update' || context.disableRedirects) return doc
    const previousDoc =
      (context[liveKey(collection, doc.id)] as Doc | undefined) ?? args.previousDoc
    const slugField = config.flattenedFields.find((field) => field.name === 'slug')
    const locales: readonly Locale[] = slugField?.localized
      ? isLocale(req.locale)
        ? [req.locale]
        : []
      : LOCALES
    for (const locale of locales) {
      if (!isLive(previousDoc, locale) || !isLive(doc, locale)) continue
      const before = await contentPath(req.payload, collection, previousDoc, locale, req)
      const after = await contentPath(req.payload, collection, doc, locale, req)
      if (before && after && before !== after) await addRedirect(req, before, after)
    }
    return doc
  }
}

/** A subject's new slug changes the address of every live course under it. */
export const redirectCoursesOnSubjectChange: CollectionAfterChangeHook = async ({
  context,
  doc,
  operation,
  previousDoc,
  req,
}) => {
  if (operation !== 'update' || context.disableRedirects || !isLocale(req.locale)) return doc
  const locale = req.locale
  const before = previousDoc?.slug
  const after = doc.slug
  if (!before || !after || before === after || !isLive(previousDoc, locale)) return doc
  const courses = await keepRequestLocale(req, (own) =>
    req.payload.find({
      collection: 'courses',
      where: { subject: { equals: doc.id } },
      locale,
      fallbackLocale: false,
      depth: 0,
      pagination: false,
      overrideAccess: true,
      req: own,
    }),
  )
  for (const course of courses.docs) {
    if (!isLive(course, locale) || !course.slug) continue
    await addRedirect(
      req,
      coursePath(locale, before, course.slug),
      coursePath(locale, after, course.slug),
    )
  }
  return doc
}
