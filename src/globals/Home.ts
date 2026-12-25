import type { Field, GlobalConfig } from 'payload'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

import { anyone, isStaff } from '@/access'
import { seoField } from '@/fields/seo'
import { revalidateLocalizedGlobal } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

type HomeMessages = typeof fr.Home
type FieldName = keyof typeof fr.Admin.home.fields
type Pick = (home: HomeMessages) => string | readonly object[]

const DEFAULTS: Record<string, HomeMessages> = { fr: fr.Home, ar: ar.Home, en: en.Home }

/**
 * A field's starting text in the language being edited, from messages/{locale}.json "Home": the
 * panel shows what the site shows, and the site falls back to the same text for an empty field.
 */
function fromMessages(pick: Pick) {
  return ({ locale }: { locale?: string }) =>
    structuredClone(pick(DEFAULTS[isLocale(locale) ? locale : DEFAULT_LOCALE]!)) as never
}

type Description = ReturnType<typeof t>

function text(
  name: FieldName,
  pick: Pick,
  { long = false, description }: { long?: boolean; description?: Description } = {},
): Field {
  const base = {
    name,
    localized: true,
    label: t(`home.fields.${name}`),
    defaultValue: fromMessages(pick),
    admin: description ? { description } : undefined,
  }
  return long ? { ...base, type: 'textarea' } : { ...base, type: 'text' }
}

const textarea = (name: FieldName, pick: Pick, description?: Description) =>
  text(name, pick, { long: true, description })

function steps(pick: Pick): Field {
  return {
    name: 'steps',
    type: 'array',
    localized: true,
    minRows: 1,
    maxRows: 4,
    label: t('home.fields.steps'),
    labels: { singular: t('home.fields.step'), plural: t('home.fields.steps') },
    defaultValue: fromMessages(pick),
    fields: [
      { name: 'title', type: 'text', required: true, label: t('home.fields.title') },
      { name: 'text', type: 'textarea', required: true, label: t('home.fields.text') },
    ],
  }
}

/**
 * The home page's own texts (plan 11), section by section, in each language. The courses,
 * subjects, teacher, packages and questions shown come from their collections; here only which
 * ones and in what order. Every field may stay empty: the page then shows the text from
 * messages/{locale}.json, so a new database renders the approved design as it is.
 */
export const Home: GlobalConfig = {
  slug: 'home',
  label: t('home.label'),
  admin: { group: t('groups.content'), description: t('home.description') },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateLocalizedGlobal('home')] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'hero',
          label: t('home.tabs.hero'),
          fields: [text('title', (h) => h.title), textarea('lead', (h) => h.lead)],
        },
        {
          name: 'start',
          label: t('home.tabs.start'),
          fields: [text('title', (h) => h.start.title)],
        },
        {
          name: 'lesson',
          label: t('home.tabs.lesson'),
          fields: [
            text('title', (h) => h.lesson.title),
            textarea('text', (h) => h.lesson.text),
            {
              type: 'row',
              fields: [
                text('word', (h) => h.lesson.word),
                text('mark', (h) => h.lesson.mark, {
                  description: t('home.descriptions.mark'),
                }),
              ],
            },
            text('gloss', (h) => h.lesson.gloss),
            text('note', (h) => h.lesson.note),
            text('you', (h) => h.lesson.you),
            steps((h) => h.lesson.steps),
          ],
        },
        {
          name: 'whatsapp',
          label: t('home.tabs.whatsapp'),
          fields: [
            text('title', (h) => h.whatsapp.title),
            textarea('text', (h) => h.whatsapp.text),
            steps((h) => h.whatsapp.steps),
            {
              name: 'chat',
              type: 'array',
              localized: true,
              maxRows: 6,
              label: t('home.fields.chat'),
              labels: { singular: t('home.fields.message'), plural: t('home.fields.chat') },
              defaultValue: fromMessages((h) => h.whatsapp.chat),
              fields: [
                {
                  name: 'from',
                  type: 'select',
                  required: true,
                  defaultValue: 'institute',
                  label: t('home.fields.from'),
                  options: [
                    { value: 'institute', label: t('home.from.institute') },
                    { value: 'visitor', label: t('home.from.visitor') },
                  ],
                },
                { name: 'text', type: 'textarea', required: true, label: t('home.fields.message') },
              ],
            },
            {
              type: 'row',
              fields: [
                text('call', (h) => h.whatsapp.call),
                text('callTime', (h) => h.whatsapp.callTime),
              ],
            },
          ],
        },
        {
          name: 'courses',
          label: t('home.tabs.courses'),
          fields: [
            text('title', (h) => h.courses.title),
            textarea('text', (h) => h.courses.text),
            {
              name: 'courses',
              type: 'relationship',
              relationTo: 'courses',
              hasMany: true,
              maxRows: 6,
              filterOptions: { archived: { not_equals: true } },
              label: t('home.fields.courses'),
              admin: { description: t('home.descriptions.courses') },
            },
          ],
        },
        {
          name: 'teacher',
          label: t('home.tabs.teacher'),
          fields: [
            text('title', (h) => h.teacher.title),
            textarea('text', (h) => h.teacher.text, t('home.descriptions.teacherText')),
            {
              name: 'teacher',
              type: 'relationship',
              relationTo: 'teachers',
              filterOptions: { active: { equals: true } },
              label: t('home.fields.teacher'),
              admin: { description: t('home.descriptions.teacher') },
            },
            text('ask', (h) => h.teacher.ask),
            textarea('askMessage', (h) => h.teacher.askMessage, t('home.descriptions.askMessage')),
          ],
        },
        {
          name: 'progress',
          label: t('home.tabs.progress'),
          fields: [
            text('title', (h) => h.progress.title),
            textarea('text', (h) => h.progress.text),
          ],
        },
        {
          name: 'pricing',
          label: t('home.tabs.pricing'),
          fields: [text('title', (h) => h.pricing.title), textarea('text', (h) => h.pricing.text)],
        },
        {
          name: 'testimonials',
          label: t('home.tabs.testimonials'),
          description: t('home.descriptions.testimonials'),
          fields: [text('title', (h) => h.testimonials.title)],
        },
        {
          name: 'faq',
          label: t('home.tabs.faq'),
          fields: [
            text('title', (h) => h.faq.title),
            {
              name: 'faqs',
              type: 'relationship',
              relationTo: 'faqs',
              hasMany: true,
              maxRows: 5,
              label: t('home.fields.faqs'),
              admin: { description: t('home.descriptions.faqs') },
            },
          ],
        },
        { label: t('home.tabs.seo'), fields: [seoField()] },
      ],
    },
  ],
}
