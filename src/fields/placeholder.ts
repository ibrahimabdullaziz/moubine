import type { CheckboxField } from 'payload'

import { t } from '@/i18n/admin'

/**
 * Marks starter content made by `pnpm seed`. `pnpm seed:clear` deletes these records only, the
 * panel counts what is left, and the whole site is `noindex` while one of them is published.
 * Untick it once the record holds the real content.
 */
export function placeholderField(): CheckboxField {
  return {
    name: 'isPlaceholder',
    type: 'checkbox',
    defaultValue: false,
    index: true,
    label: t('fields.isPlaceholder'),
    admin: { position: 'sidebar', description: t('descriptions.isPlaceholder') },
  }
}
