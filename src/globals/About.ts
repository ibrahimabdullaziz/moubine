import type { Field, GlobalConfig } from 'payload'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

import { anyone, isStaff } from '@/access'
import { seoField } from '@/fields/seo'
import { revalidateLocalizedGlobal } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

type AboutMessages = typeof fr.About
type Pick = (about: AboutMessages) => string | readonly object[]

const DEFAULTS: Record<string, AboutMessages> = { fr: fr.About, ar: ar.About, en: en.About }

/**
 * A field's starting text in the language being edited, from messages/{locale}.json "About": the
 * panel shows what the site shows, and the site falls back to the same text for an empty field.
 */
function fromMessages(pick: Pick) {
  return ({ locale }: { locale?: string }) =>
    structuredClone(pick(DEFAULTS[isLocale(locale) ? locale : DEFAULT_LOCALE]!)) as never
}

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

/**
 * The "À propos" page's own texts (plan 13), section by section, in each language. Every field
 * may stay empty: the page then shows the text from messages/{locale}.json, so a new database
 * renders the starting version, with the client's own facts (the story, who the lessons do not
 * suit) in brackets until written.
 */
export const About: GlobalConfig = {
  slug: 'about',
  label: t('about.label'),
  admin: { group: t('groups.content'), description: t('about.description') },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateLocalizedGlobal('about')] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'hero',
          label: t('about.tabs.hero'),
          fields: [text('title', (a) => a.title), text('lead', (a) => a.lead, true)],
        },
        {
          name: 'story',
          label: t('about.tabs.story'),
          fields: [text('title', (a) => a.story.title), text('text', (a) => a.story.text, true)],
        },
        {
          name: 'method',
          label: t('about.tabs.method'),
          fields: [text('title', (a) => a.method.title), items((a) => a.method.items)],
        },
        {
          name: 'forWhom',
          label: t('about.tabs.forWhom'),
          fields: [text('title', (a) => a.forWhom.title), items((a) => a.forWhom.items)],
        },
        {
          name: 'notFor',
          label: t('about.tabs.notFor'),
          fields: [text('title', (a) => a.notFor.title), items((a) => a.notFor.items)],
        },
        {
          name: 'safeguarding',
          label: t('about.tabs.safeguarding'),
          fields: [
            text('title', (a) => a.safeguarding.title),
            text('text', (a) => a.safeguarding.text, true),
            items((a) => a.safeguarding.items, t('about.descriptions.safeguarding')),
          ],
        },
        { label: t('seo.label'), fields: [seoField()] },
      ],
    },
  ],
}
