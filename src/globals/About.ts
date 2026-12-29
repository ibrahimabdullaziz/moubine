import type { GlobalConfig } from 'payload'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

import { anyone, isStaff } from '@/access'
import { seoField } from '@/fields/seo'
import { revalidateLocalizedGlobal } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'

import { messageFields } from './messageFields'

type AboutMessages = typeof fr.About

const { text, items } = messageFields<AboutMessages>({ fr: fr.About, ar: ar.About, en: en.About })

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
