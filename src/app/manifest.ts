import type { MetadataRoute } from 'next'

import { COLORS } from '@/design/colors'

import fr from '../../messages/fr.json'

/** Web app manifest at /manifest.webmanifest, in the default language. Icons are in public/. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: fr.Site.name,
    short_name: fr.Site.name,
    description: fr.Site.description,
    start_url: '/',
    display: 'browser',
    background_color: COLORS.paper,
    theme_color: COLORS.green,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
