import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { AccountPage } from '@/components/site/account/AccountPage'
import { RegisterForm, type RegisterTexts } from '@/components/site/account/AccountForms'
import type { LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/account/register' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.register')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

export default async function RegisterPage() {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const t = await getTranslations('Account.register')
  const root = await getTranslations('Account')
  const shell = await getTranslations('Shell.nav')

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: shell('account'), href: '/account' }, { label: t('title') }]}
      title={t('title')}
      lead={t('lead')}
    >
      <RegisterForm texts={root.raw('register') as RegisterTexts} locale={locale} />
    </AccountPage>
  )
}
