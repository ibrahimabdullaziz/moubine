import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { LettersRing } from '@/components/brand/LettersRing'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { getRingLetters } from '@/data/content'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { isLocale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/' }

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale()
  return {
    alternates: {
      canonical: isLocale(locale) ? localizedPath('/', locale) : '/',
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

// Temporary page until plan 11, which builds the sections of the home under this hero.
export default async function HomePage() {
  const locale = await getLocale()
  const t = await getTranslations('Site')
  const home = await getTranslations('Home')
  const shell = await getTranslations('Shell')
  const letters = await getRingLetters(isLocale(locale) ? locale : 'fr')

  return (
    <SiteShell page={page} tone="dark">
      <section className="overflow-hidden bg-green text-paper">
        <div className="flex flex-col items-center px-5 pt-[clamp(28px,3.4vw,52px)] text-center">
          <h1 className="max-w-[14em] text-h1 leading-[1.1] ar:leading-[1.3]">{home('title')}</h1>
          <p className="mt-6 max-w-[33em] text-xl text-balance text-muted-on-dark">
            {home('lead')}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <ButtonLink href="/book" tone="dark" data-main-action>
              {shell('book')}
            </ButtonLink>
            <WhatsAppLink tone="dark">{shell('whatsapp')}</WhatsAppLink>
          </div>
        </div>
        <LettersRing letters={letters} rise />
      </section>
      <p className="px-5 py-section text-center text-muted">{t('comingSoon')}</p>
    </SiteShell>
  )
}
