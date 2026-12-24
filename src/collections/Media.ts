import path from 'path'
import type { CollectionConfig } from 'payload'
import { fileURLToPath } from 'url'

import { anyone, isStaff } from '@/access'
import { revalidateCollection } from '@/hooks/revalidate'
import { t } from '@/i18n/admin'

const dirname = path.dirname(fileURLToPath(import.meta.url))

/** Widths served to the site. Each is WebP; a width larger than the original is skipped. */
export const MEDIA_WIDTHS = { sm: 480, md: 960, lg: 1600 } as const

/** Public images. Stored in the public R2 bucket, or in uploads/media without R2 keys. */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: t('media.singular'), plural: t('media.plural') },
  admin: { group: t('groups.content') },
  access: {
    read: anyone,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  // Pages that show an image are tagged `media`: a new alt text refreshes them.
  hooks: revalidateCollection('media'),
  upload: {
    staticDir: path.resolve(dirname, '../../uploads/media'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    focalPoint: true,
    crop: true,
    adminThumbnail: 'sm',
    imageSizes: Object.entries(MEDIA_WIDTHS).map(([name, width]) => ({
      name,
      width,
      withoutEnlargement: true,
      formatOptions: { format: 'webp', options: { quality: 80 } },
    })),
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      localized: true,
      label: t('media.fields.alt'),
      admin: { description: t('media.descriptions.alt') },
    },
  ],
}
