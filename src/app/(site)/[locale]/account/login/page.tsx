import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'

import { LoginView } from '@/components/site/account/LoginView'
import { getSessionUser } from '@/data/session'
import type { LocalizedPage } from '@/i18n/alternates'
import { localizedPath } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/account/login' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.login')
  // A personal page: never in a search engine.
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/** Log in. Someone already signed in goes to their space. Reads the session: per request. */
export default async function LoginPage() {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  if (await getSessionUser()) redirect(localizedPath('/account', locale))
  return <LoginView page={page} locale={locale} />
}
