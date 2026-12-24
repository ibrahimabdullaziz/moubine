import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { LocaleSuggestion } from '@/components/site/LocaleSuggestion'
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

// Temporary page until plan 11; the switcher and bar move to the header in plan 10.
export default async function HomePage() {
  const t = await getTranslations('Site')

  return (
    <>
      <LocaleSuggestion page={page} />
      <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-6 text-center">
        <h1 className="text-3xl font-semibold">{t('name')}</h1>
        <p>{t('description')}</p>
        <p className="text-sm opacity-70">{t('comingSoon')}</p>
        <LocaleSwitcher page={page} className="mt-6" />
      </main>
    </>
  )
}
