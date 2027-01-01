import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import { AccountPage } from '@/components/site/account/AccountPage'
import { ForgotForm, type ForgotTexts } from '@/components/site/account/AccountForms'
import type { LocalizedPage } from '@/i18n/alternates'

const page: LocalizedPage = { pathname: '/account/forgot' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.forgot')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

export default async function ForgotPage() {
  const t = await getTranslations('Account.forgot')
  const root = await getTranslations('Account')
  const login = await getTranslations('Account.login')
  const shell = await getTranslations('Shell.nav')

  return (
    <AccountPage
      page={page}
      crumbs={[
        { label: shell('account'), href: '/account' },
        { label: login('title'), href: '/account/login' },
        { label: t('title') },
      ]}
      title={t('title')}
      lead={t('lead')}
    >
      <ForgotForm texts={root.raw('forgot') as ForgotTexts} />
    </AccountPage>
  )
}
