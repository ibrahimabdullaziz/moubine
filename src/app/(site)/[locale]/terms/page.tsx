import type { Metadata } from 'next'

import { LegalPage, legalMetadata } from '@/components/site/legal/LegalPage'
import type { LocalizedPage } from '@/i18n/alternates'

const page = { pathname: '/terms' } as const satisfies LocalizedPage

export const generateMetadata = (): Promise<Metadata> => legalMetadata('terms', page)

export default function TermsPage() {
  return <LegalPage document="terms" page={page} />
}
