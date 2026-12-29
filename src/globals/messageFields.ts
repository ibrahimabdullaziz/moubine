import type { Field } from 'payload'

import { t } from '@/i18n/admin'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

/**
 * Fields whose starting text is the site's own, from messages/{locale}.json (About, Pricing):
 * the panel shows what the site shows, and the site falls back to the same text for an empty
 * field. `defaults` maps a language to its messages for one page, and `pick` takes the text.
 */
export function messageFields<M>(defaults: Record<string, M>) {
  type Pick = (messages: M) => string | readonly object[]

  const fromMessages =
    (pick: Pick) =>
    ({ locale }: { locale?: string }) =>
      structuredClone(pick(defaults[isLocale(locale) ? locale : DEFAULT_LOCALE]!)) as never

  function text(name: 'title' | 'lead' | 'text', pick: Pick, long = false): Field {
    const base = {
      name,
      localized: true,
      label: t(`home.fields.${name}`),
      defaultValue: fromMessages(pick),
    }
    return long ? { ...base, type: 'textarea' } : { ...base, type: 'text' }
  }

  function items(pick: Pick, description?: ReturnType<typeof t>): Field {
    return {
      name: 'items',
      type: 'array',
      localized: true,
      maxRows: 8,
      label: t('about.fields.items'),
      labels: { singular: t('about.fields.item'), plural: t('about.fields.items') },
      defaultValue: fromMessages(pick),
      admin: description ? { description } : undefined,
      fields: [
        { name: 'title', type: 'text', required: true, label: t('home.fields.title') },
        { name: 'text', type: 'textarea', required: true, label: t('home.fields.text') },
      ],
    }
  }

  return { text, items }
}
