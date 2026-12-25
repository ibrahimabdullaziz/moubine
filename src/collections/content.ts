import type { CollectionConfig } from 'payload'

import { isRoutedCollection } from '@/data/contentPath'
import { requireFilledLocales } from '@/hooks/publishable'
import { revalidateCollection } from '@/hooks/revalidate'
import { redirectOnSlugChange, rememberLiveDoc } from '@/hooks/slugRedirects'
import type { SharedFieldName } from '@/i18n/admin'
import { env } from '@/env'

type Hooks = NonNullable<CollectionConfig['hooks']>

/**
 * The hooks every public collection gets: no language published with empty required fields,
 * a redirect when a live slug changes, and fresh pages after each save or delete.
 */
export function contentHooks(
  slug: string,
  { required, extra = {} }: { required: readonly SharedFieldName[]; extra?: Hooks },
): Hooks {
  const revalidate = revalidateCollection(slug)
  return {
    ...extra,
    beforeChange: [
      ...(extra.beforeChange ?? []),
      requireFilledLocales(required),
      ...(isRoutedCollection(slug) ? [rememberLiveDoc(slug)] : []),
    ],
    afterChange: [
      ...(extra.afterChange ?? []),
      ...(isRoutedCollection(slug) ? [redirectOnSlugChange(slug)] : []),
      ...(revalidate.afterChange ?? []),
    ],
    afterDelete: [...(extra.afterDelete ?? []), ...(revalidate.afterDelete ?? [])],
  }
}

/** Drafts with a version history, for courses, posts and pages. */
export const DRAFTS: CollectionConfig['versions'] = { drafts: true, maxPerDoc: 25 }

/**
 * The admin's "Preview" button: /api/preview checks the editor is logged in as staff, turns on
 * draft mode and opens the page in that language.
 */
export function previewUrl(collection: string) {
  return (doc: Record<string, unknown>, { locale }: { locale: string }) =>
    doc.id
      ? `${env.NEXT_PUBLIC_SITE_URL}/api/preview?${new URLSearchParams({
          collection,
          id: String(doc.id),
          locale,
        })}`
      : null
}
