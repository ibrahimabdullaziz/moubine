import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import messages from '../../../messages/fr.json'
import './globals.css'

// Temporary single-locale root layout. Plan 03 moves it under [locale] with next-intl.
export const metadata: Metadata = {
  title: messages.Site.name,
  description: messages.Site.description,
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" dir="ltr">
      <body>{children}</body>
    </html>
  )
}
