import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { AccountPage } from '@/components/site/account/AccountPage'
import { ResetForm, type ResetTexts } from '@/components/site/account/AccountForms'
import type { LocalizedPage } from '@/i18n/alternates'

const page: LocalizedPage = { pathname: '/account/reset' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.reset')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * Opened from the link in the reset e-mail, which carries `?token=`. Showing the form changes
 * nothing; the password changes when the form is sent. Per request, never indexed.
 */
export default async function ResetPage({ searchParams }: PageProps<'/[locale]/account/reset'>) {
  await getLocale()
  const raw = (await searchParams).token
  const token = typeof raw === 'string' ? raw : ''
  const t = await getTranslations('Account.reset')
  const root = await getTranslations('Account')
  const login = await getTranslations('Account.login')
  const shell = await getTranslations('Shell.nav')
  const texts: ResetTexts = {
    ...(root.raw('reset') as ResetTexts),
    hint: t('lead'),
    login: login('submit'),
  }

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: shell('account'), href: '/account' }, { label: t('title') }]}
      title={t('title')}
    >
      <ResetForm texts={texts} token={token} />
    </AccountPage>
  )
}
