import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'
import path from 'path'
import { fileURLToPath } from 'url'

// Validates env vars before Next starts; a missing value stops dev/build with its name.
import { env } from './src/env'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// Points next-intl at src/i18n/request.ts.
const withNextIntl = createNextIntlPlugin()

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
    ],
    // With R2 on, images come from the public bucket's domain.
    remotePatterns: env.NEXT_PUBLIC_MEDIA_URL ? [new URL(`${env.NEXT_PUBLIC_MEDIA_URL}/**`)] : [],
  },
  // French is the default language and lives without a prefix: `/fr/…` is the same page twice,
  // so it moves for good to the address without it (next-intl alone would answer a temporary 307).
  async redirects() {
    return [
      { source: '/fr', destination: '/', permanent: true },
      { source: '/fr/:path*', destination: '/:path*', permanent: true },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(withNextIntl(nextConfig), { devBundleServerPackages: false })
