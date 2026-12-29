import type { Metadata } from 'next'

import { LegalPage, legalMetadata } from '@/components/site/legal/LegalPage'
import type { LocalizedPage } from '@/i18n/alternates'

const page = { pathname: '/privacy' } as const satisfies LocalizedPage

export const generateMetadata = (): Promise<Metadata> => legalMetadata('privacy', page)

export default function PrivacyPage() {
  return <LegalPage document="privacy" page={page} />
}
