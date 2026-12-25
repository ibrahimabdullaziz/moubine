import type { CollectionSlug, Payload, Where } from 'payload'

import { LOCALES } from '@/i18n/locales'

/**
 * Collections that can hold starter content (`isPlaceholder`), in the order `seed:clear` deletes
 * them: a record before the records it points at.
 */
export const PLACEHOLDER_COLLECTIONS = [
  'availability-rules',
  'posts',
  'courses',
  'faqs',
  'packages',
  'subjects',
  'teachers',
] as const satisfies readonly CollectionSlug[]

export type PlaceholderCollection = (typeof PLACEHOLDER_COLLECTIONS)[number]

/** Shown on the site: a placeholder there keeps the site out of search engines. */
const PUBLIC = new Set<PlaceholderCollection>([
  'posts',
  'courses',
  'faqs',
  'packages',
  'subjects',
  'teachers',
])

function wherePlaceholder(payload: Payload, collection: PlaceholderCollection, published: boolean) {
  const and: Where[] = [{ isPlaceholder: { equals: true } }]
  if (published) {
    and.push({ publishedLocales: { in: [...LOCALES] } })
    if (payload.collections[collection].config.versions?.drafts) {
      and.push({ _status: { equals: 'published' } })
    }
  }
  return { and }
}

/** How many placeholders each collection still holds (all of them, or the published ones). */
export async function countPlaceholders(
  payload: Payload,
  { published = false }: { published?: boolean } = {},
): Promise<Record<PlaceholderCollection, number>> {
  const collections = PLACEHOLDER_COLLECTIONS.filter((c) => !published || PUBLIC.has(c))
  const counts = await Promise.all(
    collections.map(async (collection) => {
      const { totalDocs } = await payload.count({
        collection,
        where: wherePlaceholder(payload, collection, published),
        overrideAccess: true,
      })
      return [collection, totalDocs] as const
    }),
  )
  const result = Object.fromEntries(PLACEHOLDER_COLLECTIONS.map((c) => [c, 0])) as Record<
    PlaceholderCollection,
    number
  >
  for (const [collection, total] of counts) result[collection] = total
  return result
}

export const PUBLIC_PLACEHOLDER_COLLECTIONS = PLACEHOLDER_COLLECTIONS.filter((c) => PUBLIC.has(c))
