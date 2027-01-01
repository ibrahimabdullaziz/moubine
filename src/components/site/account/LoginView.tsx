import { getTranslations } from 'next-intl/server'

import type { LocalizedPage } from '@/i18n/alternates'
import type { Locale } from '@/i18n/locales'

import { LoginForm, type LoginTexts } from './AccountForms'
import { AccountPage } from './AccountPage'

/**
 * The log-in form inside an account page. `/account` shows it to someone who is not signed in
 * instead of redirecting, so the "Mon espace" link in every header points at a page that answers
 * 200 (and is not indexed), not at a redirect.
 */
export async function LoginView({ page, locale }: { page: LocalizedPage; locale: Locale }) {
  const t = await getTranslations('Account.login')
  const root = await getTranslations('Account')
  const shell = await getTranslations('Shell.nav')
  return (
    <AccountPage
      page={page}
      crumbs={[{ label: shell('account'), href: '/account' }, { label: t('title') }]}
      title={t('title')}
      lead={t('lead')}
    >
      <LoginForm texts={root.raw('login') as LoginTexts} locale={locale} />
    </AccountPage>
  )
}
