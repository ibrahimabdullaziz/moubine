import type { Field, GlobalConfig } from 'payload'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

import { anyone, isStaff } from '@/access'
import { integerField } from '@/fields/number'
import { seoField } from '@/fields/seo'
import { revalidateLocalizedGlobal } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

export const LEGAL_DOCUMENTS = ['legalNotice', 'terms', 'privacy'] as const
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number]

const catalogs = { fr: fr.Legal, ar: ar.Legal, en: en.Legal }

const fromMessages =
  (document: LegalDocument, pick: 'title' | 'sections') =>
  ({ locale }: { locale?: string }) =>
    structuredClone(catalogs[isLocale(locale) ? locale : DEFAULT_LOCALE][document][pick]) as never

function documentFields(document: LegalDocument): Field[] {
  return [
    {
      name: 'title',
      type: 'text',
      localized: true,
      label: t('home.fields.title'),
      defaultValue: fromMessages(document, 'title'),
    },
    {
      type: 'row',
      fields: [
        // The order saves this number, so a customer can later see what they agreed to.
        integerField({
          name: 'version',
          defaultValue: 1,
          min: 1,
          label: t('legal.fields.version'),
          admin: { description: t('legal.descriptions.version') },
        }),
        {
          name: 'updatedOn',
          type: 'date',
          label: t('legal.fields.updatedOn'),
          admin: {
            date: { pickerAppearance: 'dayOnly' },
            description: t('legal.descriptions.updatedOn'),
          },
        },
      ],
    },
    seoField(),
    {
      name: 'sections',
      type: 'array',
      localized: true,
      maxRows: 20,
      label: t('legal.fields.sections'),
      labels: { singular: t('legal.fields.section'), plural: t('legal.fields.sections') },
      defaultValue: fromMessages(document, 'sections'),
      admin: { description: t('legal.descriptions.sections') },
      fields: [
        { name: 'title', type: 'text', required: true, label: t('home.fields.title') },
        { name: 'text', type: 'textarea', required: true, label: t('home.fields.text') },
      ],
    },
  ]
}

/**
 * The three legal pages (plan 15). The starting text is a draft from messages/{locale}.json with
 * everything only the client knows in [brackets]; a lawyer reviews it before the first sale.
 * `version` goes up with every change that matters, and the order keeps the number accepted.
 */
export const Legal: GlobalConfig = {
  slug: 'legal',
  label: t('legal.label'),
  admin: { group: t('groups.content'), description: t('legal.description') },
  access: { read: anyone, update: isStaff },
  hooks: { afterChange: [revalidateLocalizedGlobal('legal')] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        ...LEGAL_DOCUMENTS.map((document) => ({
          name: document,
          label: t(`legal.tabs.${document}`),
          fields: documentFields(document),
        })),
      ],
    },
  ],
}
