import path from 'path'
import type { CollectionConfig } from 'payload'
import { fileURLToPath } from 'url'

import { anyone, isStaff } from '@/access'
import { t } from '@/i18n/admin'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Public files to download: free PDFs, cards and trackers behind the `resources` pages. Stored
 * with the public images (R2 public bucket, or uploads/documents). Paid files go to `private-files`.
 */
export const Documents: CollectionConfig = {
  slug: 'documents',
  labels: { singular: t('documents.singular'), plural: t('documents.plural') },
  admin: {
    group: t('groups.content'),
    description: t('documents.description'),
    defaultColumns: ['filename', 'title', 'filesize', 'updatedAt'],
  },
  access: { read: anyone, create: isStaff, update: isStaff, delete: isStaff },
  upload: {
    staticDir: path.resolve(dirname, '../../uploads/documents'),
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
  },
  fields: [{ name: 'title', type: 'text', localized: true, label: t('fields.title') }],
}
