import { revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  FlattenedField,
  GlobalAfterChangeHook,
} from 'payload'

import { contentTag, globalTag } from '@/data/tags'
import { isLocale, LOCALES, type Locale } from '@/i18n/locales'

const IGNORED = new Set(['updatedAt', 'createdAt'])

/**
 * Marks cached pages stale. `{ expire: 0 }`: the next visitor gets the new text, not one last
 * stale copy, so an edit shows within seconds. Outside a Next request (seed scripts, migrations,
 * tests through the Local API) there is no cache to clear, and Next throws an invariant: skipped.
 */
export function revalidateTags(tags: readonly string[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag, { expire: 0 })
    } catch (error) {
      if (error instanceof Error && error.message.includes('static generation store missing')) {
        return
      }
      throw error
    }
  }
}

/** True when only localized fields differ: the other languages' pages are unaffected. */
export function onlyLocalizedChanged(
  fields: readonly FlattenedField[],
  doc: Record<string, unknown>,
  previousDoc: Record<string, unknown> | undefined,
): boolean {
  if (!previousDoc) return false
  return fields.every((field) => {
    if (field.localized || IGNORED.has(field.name)) return true
    const now = doc[field.name]
    const before = previousDoc[field.name]
    // A group such as `seo`, or a named tab, mixes localized and shared fields: look inside it.
    if ((field.type === 'group' || field.type === 'tab') && 'flattenedFields' in field) {
      return onlyLocalizedChanged(
        field.flattenedFields,
        (now ?? {}) as Record<string, unknown>,
        (before ?? {}) as Record<string, unknown>,
      )
    }
    return JSON.stringify(idsOnly(now)) === JSON.stringify(idsOnly(before))
  })
}

/** A populated relation compares by its id, so depth does not count as a change. */
function idsOnly(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(idsOnly)
  if (value && typeof value === 'object' && 'id' in value) return (value as { id: unknown }).id
  return value
}

/**
 * Revalidation for a public collection: after a save, the tags of the language that was edited,
 * or of every language when a shared field (price, cover, status, published languages) changed.
 * Pass `context: { disableRevalidate: true }` to skip it, as the seed does.
 */
export function revalidateCollection(
  slug: string,
): Pick<NonNullable<CollectionConfig['hooks']>, 'afterChange' | 'afterDelete'> {
  const afterChange: CollectionAfterChangeHook = ({
    collection,
    context,
    doc,
    previousDoc,
    req,
  }) => {
    if (context.disableRevalidate) return doc
    const edited = isLocale(req.locale) ? req.locale : undefined
    const locales: readonly Locale[] =
      edited && onlyLocalizedChanged(collection.flattenedFields, doc, previousDoc)
        ? [edited]
        : LOCALES
    revalidateTags(locales.map((locale) => contentTag(slug, locale)))
    return doc
  }
  const afterDelete: CollectionAfterDeleteHook = ({ context, doc }) => {
    if (!context.disableRevalidate)
      revalidateTags(LOCALES.map((locale) => contentTag(slug, locale)))
    return doc
  }
  return { afterChange: [afterChange], afterDelete: [afterDelete] }
}

/** For a collection read without a language, like `redirects`. */
export function revalidateGlobalTag(
  slug: string,
): Pick<NonNullable<CollectionConfig['hooks']>, 'afterChange' | 'afterDelete'> {
  const run = ({ context }: { context: Record<string, unknown> }) => {
    if (!context.disableRevalidate) revalidateTags([globalTag(slug)])
  }
  return {
    afterChange: [(args) => (run(args), args.doc)],
    afterDelete: [(args) => (run(args), args.doc)],
  }
}

/**
 * For a global read per language, like the home page texts: the tags of the language that was
 * edited, or of every language when a shared field (a chosen course, the teacher) changed.
 */
export function revalidateLocalizedGlobal(slug: string): GlobalAfterChangeHook {
  return ({ context, doc, global, previousDoc, req }) => {
    if (context.disableRevalidate) return doc
    const edited = isLocale(req.locale) ? req.locale : undefined
    const locales: readonly Locale[] =
      edited && onlyLocalizedChanged(global.flattenedFields, doc, previousDoc) ? [edited] : LOCALES
    revalidateTags(locales.map((locale) => contentTag(slug, locale)))
    return doc
  }
}

/** For a global read without a language, like the public settings (the WhatsApp number). */
export function revalidateSharedGlobal(slug: string): GlobalAfterChangeHook {
  return ({ context, doc }) => {
    if (!context.disableRevalidate) revalidateTags([globalTag(slug)])
    return doc
  }
}
