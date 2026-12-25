import type { CollectionSlug, FieldHook, TextField } from 'payload'

import { isSlug, slugify } from '@/domain/content/slug'
import { keepRequestLocale } from '@/hooks/sameLocale'
import { t, tIn } from '@/i18n/admin'
import { DEFAULT_LOCALE } from '@/i18n/locales'

type SlugOptions = {
  /** The field the slug is made from when left empty. */
  from: string
  /** One slug per language (the default), or one for every language. */
  localized?: boolean
}

/**
 * Fills an empty slug from the title, and tidies a typed one ("Mon Cours" → "mon-cours").
 * An Arabic title gives no Latin slug: the document's French slug is used instead.
 */
const fillSlug =
  (from: string): FieldHook =>
  async ({ value, siblingData, originalDoc, req, collection }) => {
    const typed = typeof value === 'string' ? slugify(value) : ''
    if (typed) return typed
    const source = siblingData?.[from] ?? originalDoc?.[from]
    const made = typeof source === 'string' ? slugify(source) : ''
    if (made) return made
    if (!collection || !originalDoc?.id || req.locale === DEFAULT_LOCALE) return value
    const french = await keepRequestLocale(req, (own) =>
      req.payload.findByID({
        collection: collection.slug as CollectionSlug,
        id: originalDoc.id,
        locale: DEFAULT_LOCALE,
        fallbackLocale: false,
        depth: 0,
        draft: true,
        overrideAccess: true,
        req: own,
      }),
    )
    const frenchSlug = (french as { slug?: unknown }).slug
    return typeof frenchSlug === 'string' && frenchSlug ? frenchSlug : value
  }

/**
 * The URL slug: unique per language (a unique index on slug and locale), made from the title
 * unless the editor types one. Plain Latin letters, digits and hyphens in every language.
 */
export function slugField({ from, localized = true }: SlugOptions): TextField {
  return {
    name: 'slug',
    type: 'text',
    unique: true,
    index: true,
    localized,
    label: t('fields.slug'),
    admin: { position: 'sidebar', description: t('descriptions.slug') },
    hooks: { beforeValidate: [fillSlug(from)] },
    validate: (value: string | null | undefined, { req }) =>
      !value || isSlug(value) ? true : tIn(req.i18n?.language, 'errors.invalidSlug'),
  }
}
