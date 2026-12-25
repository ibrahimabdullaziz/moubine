import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { LettersRing } from '@/components/brand/LettersRing'
import { LocaleSuggestion } from '@/components/site/LocaleSuggestion'
import { getRingLetters } from '@/data/content'
import { LocaleSwitcher } from '@/components/site/LocaleSwitcher'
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

// Temporary page until plan 11, which builds the rest of the home around this hero (header,
// booking buttons, sections). The switcher and bar move to the header in plan 10.
export default async function HomePage() {
  const locale = await getLocale()
  const t = await getTranslations('Site')
  const home = await getTranslations('Home')
  const letters = await getRingLetters(isLocale(locale) ? locale : 'fr')

  return (
    <>
      <LocaleSuggestion page={page} />
      <main>
        <section className="overflow-hidden bg-green text-paper">
          <div className="flex flex-col items-center px-5 pt-[clamp(28px,3.4vw,52px)] text-center">
            <h1 className="max-w-[14em] text-h1 leading-[1.1]">{home('title')}</h1>
            <p className="mt-6 max-w-[33em] text-xl text-balance text-muted-on-dark">
              {home('lead')}
            </p>
            <LocaleSwitcher page={page} className="mt-8" />
          </div>
          <LettersRing letters={letters} rise />
        </section>
        <p className="px-5 py-section text-center text-muted">{t('comingSoon')}</p>
      </main>
    </>
  )
}
