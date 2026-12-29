import path from 'path'
import type { CollectionConfig } from 'payload'
import { fileURLToPath } from 'url'

import { isOwner, isStaff, ownRecords } from '@/access'
import { t } from '@/i18n/admin'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/**
 * Transfer receipts and paid files. Stored in the private R2 bucket (or uploads/private).
 * Every download goes through Payload's access check, then a signed link that expires in
 * 5 minutes on R2. There is no public URL.
 */
export const PrivateFiles: CollectionConfig = {
  slug: 'private-files',
  labels: { singular: t('privateFiles.singular'), plural: t('privateFiles.plural') },
  admin: {
    group: t('groups.sales'),
    description: t('privateFiles.descriptions.collection'),
    defaultColumns: ['filename', 'kind', 'owner', 'createdAt'],
  },
  access: {
    read: ownRecords('owner'),
    create: isStaff,
    update: isStaff,
    // A receipt is evidence of a payment: only the owner may remove one.
    delete: isOwner,
  },
  upload: {
    staticDir: path.resolve(dirname, '../../uploads/private'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'receipt',
      label: t('privateFiles.fields.kind'),
      options: [
        { value: 'receipt', label: t('privateFiles.kinds.receipt') },
        { value: 'paidFile', label: t('privateFiles.kinds.paidFile') },
        { value: 'credentialProof', label: t('privateFiles.kinds.credentialProof') },
      ],
    },
    {
      name: 'owner',
      type: 'relationship',
      relationTo: 'users',
      index: true,
      label: t('privateFiles.fields.owner'),
      admin: { description: t('privateFiles.descriptions.owner') },
    },
    { name: 'note', type: 'textarea', label: t('privateFiles.fields.note') },
  ],
}
