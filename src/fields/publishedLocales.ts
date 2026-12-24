import type { Field } from 'payload'

import { t } from '../i18n/admin'
import { DEFAULT_LOCALE, LOCALES, type Locale } from '../i18n/locales'

/**
 * The languages a piece of content is ready in. It drives three things: whether the page exists
 * in that language (a real 404 otherwise), its hreflang links, and the sitemap.
 * Add it to every public collection (plan 07): `fields: [publishedLocalesField(), …]`.
 */
export function publishedLocalesField({
  defaultValue = [DEFAULT_LOCALE],
}: { defaultValue?: Locale[] } = {}): Field {
  return {
    name: 'publishedLocales',
    type: 'select',
    hasMany: true,
    // Content that starts unpublished (testimonials) may have no language at all.
    required: defaultValue.length > 0,
    defaultValue,
    index: true,
    label: t('publishedLocales.label'),
    admin: { description: t('publishedLocales.description'), position: 'sidebar' },
    options: LOCALES.map((value) => ({ value, label: t(`locales.${value}`) })),
  }
}

/** True when the document is published in this language. A missing field means not published. */
export function isPublishedIn(
  doc: { publishedLocales?: readonly string[] | null },
  locale: Locale,
): boolean {
  return doc.publishedLocales?.includes(locale) ?? false
}
