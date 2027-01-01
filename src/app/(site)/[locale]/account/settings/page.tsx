import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { AccountPage } from '@/components/site/account/AccountPage'
import { SettingsForm, type SettingsTexts } from '@/components/site/account/SettingsForm'
import { Button } from '@/components/ui/Button'
import { getSessionUser } from '@/data/session'
import { USUAL_ZONES } from '@/domain/people/zones'
import type { LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale } from '@/i18n/locales'
import { redirect } from '@/i18n/navigation'

import { logOut } from '../actions'

const page: LocalizedPage = { pathname: '/account/settings' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Account.settings')
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/** Language, time zone and log-out of every device. The number and address change through the institute. */
export default async function SettingsPage() {
  const current = await getLocale()
  const locale = isLocale(current) ? current : DEFAULT_LOCALE
  const user = await getSessionUser()
  if (!user) redirect({ href: '/account/login', locale })

  const t = await getTranslations('Account.settings')
  const home = await getTranslations('Account.home')
  const names = await getTranslations('Locale.names')
  const zones = await getTranslations('TimeZones')
  const texts: SettingsTexts = {
    language: t('language'),
    timezone: t('timezone'),
    save: t('save'),
    saved: t('saved'),
    languages: { fr: names('fr'), ar: names('ar'), en: names('en') },
    errors: { timezone: t('errors.timezone'), generic: t('errors.generic') },
  }

  return (
    <AccountPage
      page={page}
      crumbs={[{ label: home('title'), href: '/account' }, { label: t('title') }]}
      title={t('title')}
    >
      <div className="flex max-w-[34rem] flex-col gap-10">
        <dl className="flex flex-col gap-4">
          <div>
            <dt className="text-base font-medium">{t('email')}</dt>
            <dd>
              <bdi dir="ltr">{user!.email}</bdi>
            </dd>
          </div>
          <div>
            <dt className="text-base font-medium">{t('whatsapp')}</dt>
            <dd>
              <bdi dir="ltr">{user!.whatsapp ?? '—'}</bdi>
            </dd>
            <dd className="text-base text-muted">{t('whatsappHint')}</dd>
          </div>
        </dl>
        <SettingsForm
          texts={texts}
          locale={locale}
          language={user!.preferredLanguage}
          timezone={user!.timezone}
          zones={USUAL_ZONES.map(([id, key]) => ({ id, label: zones(key) }))}
        />
        <form action={logOut}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="all" value="on" />
          <Button type="submit" variant="secondary">
            {t('logoutAll')}
          </Button>
        </form>
      </div>
    </AccountPage>
  )
}
