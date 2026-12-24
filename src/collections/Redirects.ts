import type { CollectionConfig, TextFieldSingleValidation } from 'payload'

import { anyone, isStaff } from '@/access'
import { revalidateGlobalTag } from '@/hooks/revalidate'
import { t, tIn } from '@/i18n/admin'

/** A site path: starts with one slash, no domain, no query string, no trailing slash. */
export function isSitePath(value: string): boolean {
  return /^\/(?!\/)[^\s?#]*$/.test(value) && (value === '/' || !value.endsWith('/'))
}

const validateFrom: TextFieldSingleValidation = (value, { req }) =>
  value && isSitePath(value) ? true : tIn(req.i18n?.language, 'errors.invalidPath')

const validateTo: TextFieldSingleValidation = (value, { req, siblingData }) => {
  const language = req.i18n?.language
  if (!value || !isSitePath(value)) return tIn(language, 'errors.invalidPath')
  if (value === (siblingData as { from?: string }).from) return tIn(language, 'errors.redirectLoop')
  return true
}

/**
 * Old address → new address. Filled automatically when a published slug changes
 * (src/hooks/slugRedirects.ts) and editable by hand. Served by the site (plan 28 serves them as
 * 301 without chains).
 */
export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: { singular: t('redirects.singular'), plural: t('redirects.plural') },
  admin: {
    group: t('groups.settings'),
    useAsTitle: 'from',
    description: t('redirects.description'),
    defaultColumns: ['from', 'to', 'type', 'updatedAt'],
  },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  hooks: revalidateGlobalTag('redirects'),
  fields: [
    {
      name: 'from',
      type: 'text',
      required: true,
      unique: true,
      label: t('fields.from'),
      admin: { description: t('descriptions.from') },
      validate: validateFrom,
    },
    {
      name: 'to',
      type: 'text',
      required: true,
      label: t('fields.to'),
      admin: { description: t('descriptions.to') },
      validate: validateTo,
    },
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: '301',
      label: t('fields.redirectType'),
      options: [
        { value: '301', label: t('options.redirectType.permanent') },
        { value: '302', label: t('options.redirectType.temporary') },
      ],
    },
  ],
}
