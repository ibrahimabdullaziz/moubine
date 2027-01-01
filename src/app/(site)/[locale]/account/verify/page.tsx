import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { AccountPage } from '@/components/site/account/AccountPage'
import { VerifyForm, type VerifyTexts } from '@/components/site/account/AccountForms'
import type { LocalizedPage } from '@/i18n/alternates'

const page: LocalizedPage = { pathname: '/account/verify' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.verify')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * Opened from the link in the sign-up e-mail (`?token=`). It shows one button: the address is
 * confirmed when it is pressed, so a mail scanner that opens every link confirms nobody.
 */
export default async function VerifyPage({ searchParams }: PageProps<'/[locale]/account/verify'>) {
  await getLocale()
  const raw = (await searchParams).token
  const token = typeof raw === 'string' ? raw : ''
  const t = await getTranslations('Account.verify')
  const shell = await getTranslations('Shell.nav')
  const texts: VerifyTexts = {
    button: t('button'),
    ok: { title: t('ok.title'), text: t('ok.text') },
    bad: { title: t('bad.title'), text: t('bad.text'), action: t('bad.action') },
    login: t('login'),
  }

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: shell('account'), href: '/account' }, { label: t('metaTitle') }]}
      title={t('metaTitle')}
      lead={token ? t('lead') : t('bad.text')}
    >
      {token && <VerifyForm texts={texts} token={token} />}
    </AccountPage>
  )
}
