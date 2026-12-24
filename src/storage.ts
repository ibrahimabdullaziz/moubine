import { s3Storage } from '@payloadcms/storage-s3'
import type { Plugin } from 'payload'

import { R2_KEYS, type Env } from './env.schema'

/** R2 is on when every R2 variable is set (src/env.schema.ts refuses a partial config). */
export function isR2Enabled(env: Env): boolean {
  return R2_KEYS.every((key) => env[key] !== undefined)
}

/**
 * Two Cloudflare R2 buckets through the S3 API: public images and documents, and private files.
 * Without R2 keys, Payload keeps files on disk in uploads/ and serves them itself.
 * `alwaysInsertFields` keeps the database schema the same with or without R2.
 */
export function storagePlugins(env: Env): Plugin[] {
  const enabled = isR2Enabled(env)
  const config = {
    region: 'auto',
    endpoint: enabled ? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : undefined,
    credentials: enabled
      ? { accessKeyId: env.R2_ACCESS_KEY_ID!, secretAccessKey: env.R2_SECRET_ACCESS_KEY! }
      : undefined,
  }

  return [
    s3Storage({
      enabled,
      alwaysInsertFields: true,
      clientCacheKey: 'r2-public',
      bucket: env.R2_PUBLIC_BUCKET ?? 'r2-disabled',
      config,
      collections: {
        media: {
          prefix: 'media',
          // Images load straight from the bucket's public domain, without going through Next.
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            [env.NEXT_PUBLIC_MEDIA_URL, prefix, filename].filter(Boolean).join('/'),
        },
        documents: {
          prefix: 'documents',
          disablePayloadAccessControl: true,
          generateFileURL: ({ filename, prefix }) =>
            [env.NEXT_PUBLIC_MEDIA_URL, prefix, filename].filter(Boolean).join('/'),
        },
      },
    }),
    s3Storage({
      enabled,
      alwaysInsertFields: true,
      clientCacheKey: 'r2-private',
      bucket: env.R2_PRIVATE_BUCKET ?? 'r2-disabled',
      config,
      collections: {
        'private-files': {
          prefix: 'private',
          signedDownloads: { expiresIn: 5 * 60 },
        },
      },
    }),
  ]
}
