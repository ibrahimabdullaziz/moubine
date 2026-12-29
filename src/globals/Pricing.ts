import type { GlobalConfig } from 'payload'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

import { anyone, isStaff } from '@/access'
import { seoField } from '@/fields/seo'
import { revalidateLocalizedGlobal } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'

import { messageFields } from './messageFields'

type PricingMessages = typeof fr.Pricing

const { text, items } = messageFields<PricingMessages>({
  fr: fr.Pricing,
  ar: ar.Pricing,
  en: en.Pricing,
})

/**
 * The pricing page's own texts (plan 14). Prices, lessons and validity are never typed here:
 * they come from the packages. Every field may stay empty: the page then shows the text from
 * messages/{locale}.json, with what only the client knows in brackets.
 */
export const Pricing: GlobalConfig = {
  slug: 'pricing',
  label: t('pricing.label'),
  admin: { group: t('groups.content'), description: t('pricing.description') },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateLocalizedGlobal('pricing')] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          name: 'hero',
          label: t('pricing.tabs.hero'),
          fields: [text('title', (p) => p.title), text('lead', (p) => p.lead, true)],
        },
        {
          name: 'trial',
          label: t('pricing.tabs.trial'),
          fields: [text('title', (p) => p.trial.title), text('text', (p) => p.trial.text, true)],
        },
        {
          name: 'included',
          label: t('pricing.tabs.included'),
          fields: [text('title', (p) => p.included.title), items((p) => p.included.items)],
        },
        {
          name: 'notIncluded',
          label: t('pricing.tabs.notIncluded'),
          fields: [text('title', (p) => p.notIncluded.title), items((p) => p.notIncluded.items)],
        },
        {
          name: 'policy',
          label: t('pricing.tabs.policy'),
          fields: [text('title', (p) => p.policy.title)],
        },
        { label: t('seo.label'), fields: [seoField()] },
      ],
    },
  ],
}
