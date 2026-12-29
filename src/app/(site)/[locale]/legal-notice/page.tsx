import type { Metadata } from 'next'

import { LegalPage, legalMetadata } from '@/components/site/legal/LegalPage'
import type { LocalizedPage } from '@/i18n/alternates'

const page = { pathname: '/legal-notice' } as const satisfies LocalizedPage

export const generateMetadata = (): Promise<Metadata> => legalMetadata('legalNotice', page)

export default function LegalNoticePage() {
  return <LegalPage document="legalNotice" page={page} />
}
