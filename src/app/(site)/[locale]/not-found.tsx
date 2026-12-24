import { getLocale, getTranslations } from 'next-intl/server'

import { localizedPath } from '@/i18n/alternates'
import { isLocale } from '@/i18n/locales'

// Temporary look: plan 10 gives it the site shell.
export default async function NotFound() {
  const t = await getTranslations('NotFound')
  const locale = await getLocale()
  const home = localizedPath('/', isLocale(locale) ? locale : 'fr')

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      <p>{t('text')}</p>
      <a href={home} className="underline">
        {t('home')}
      </a>
    </main>
  )
}
