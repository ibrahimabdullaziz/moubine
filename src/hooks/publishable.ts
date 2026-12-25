import { APIError, type CollectionBeforeChangeHook, type CollectionSlug } from 'payload'

import { t, tIn, type SharedFieldName } from '@/i18n/admin'
import { isLocale, type Locale } from '@/i18n/locales'

import { keepRequestLocale } from './sameLocale'

type LocalizedValues = Record<string, unknown>

function isFilled(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== ''
  if (Array.isArray(value)) return value.length > 0
  return value != null
}

/**
 * Pure check behind `requireFilledLocales`: which required fields are empty in which published
 * language. `current` holds the values being saved in `currentLocale`; `stored` holds every
 * language as read with `locale: 'all'` (a localized field is `{ fr, ar, en }`, a plain one a value).
 */
export function missingForLocales({
  locales,
  fields,
  current,
  currentLocale,
  stored,
}: {
  locales: readonly string[]
  fields: readonly string[]
  current: LocalizedValues
  currentLocale: Locale | undefined
  stored: LocalizedValues
}): { locale: Locale; field: string }[] {
  const missing: { locale: Locale; field: string }[] = []
  for (const locale of locales) {
    if (!isLocale(locale)) continue
    for (const field of fields) {
      let value: unknown
      if (locale === currentLocale && field in current) {
        value = current[field]
      } else {
        const saved = stored[field]
        value =
          saved && typeof saved === 'object' && !Array.isArray(saved)
            ? (saved as Record<string, unknown>)[locale]
            : saved
      }
      if (!isFilled(value)) missing.push({ locale, field })
    }
  }
  return missing
}

/**
 * Refuses to publish a language whose required fields are empty there: ticking "Arabic" in
 * `publishedLocales` while the Arabic title or slug is blank. Draft saves are let through; the
 * check runs when the document is published (or always, without drafts).
 */
export function requireFilledLocales(
  fields: readonly SharedFieldName[],
): CollectionBeforeChangeHook {
  return async ({ collection, data, originalDoc, operation, req }) => {
    if (data._status === 'draft') return data
    const locales: readonly string[] = data.publishedLocales ?? originalDoc?.publishedLocales ?? []
    if (locales.length === 0) return data

    const stored =
      operation === 'update' && originalDoc?.id
        ? ((await keepRequestLocale(req, (own) =>
            req.payload.findByID({
              collection: collection.slug as CollectionSlug,
              id: originalDoc.id,
              locale: 'all',
              depth: 0,
              draft: Boolean(collection.versions?.drafts),
              overrideAccess: true,
              req: own,
            }),
          )) as unknown as LocalizedValues)
        : {}

    const currentLocale = isLocale(req.locale) ? req.locale : undefined
    const missing = missingForLocales({ locales, fields, current: data, currentLocale, stored })
    if (missing.length === 0) return data

    const language = req.i18n?.language
    const lang = language === 'ar' || language === 'en' ? language : 'fr'
    const list = missing
      .map(
        ({ locale, field }) =>
          `${t(`locales.${locale}`)[lang]}: ${t(`fields.${field as SharedFieldName}`)[lang]}`,
      )
      .join(', ')
    throw new APIError(
      `${tIn(language, 'errors.emptyInPublishedLocale')} ${list}`,
      400,
      undefined,
      true,
    )
  }
}
