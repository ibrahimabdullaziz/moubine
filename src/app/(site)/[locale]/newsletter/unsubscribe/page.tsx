import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import { TokenForm } from '@/components/site/newsletter/TokenForm'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { ButtonLink } from '@/components/ui/Button'
import { readToken } from '@/domain/content/newsletter'
import { env } from '@/env'
import type { LocalizedPage } from '@/i18n/alternates'

import { unsubscribeNewsletter } from '../actions'

const page: LocalizedPage = { pathname: '/newsletter/unsubscribe' }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Newsletter.unsubscribe')
  // A page reached from an e-mail, with a personal link: never in a search engine.
  return { title: t('metaTitle'), robots: { index: false, follow: false } }
}

/**
 * Opened from the link in a newsletter e-mail. It reads `?token=`, so it is rendered on each
 * request and never indexed. It checks the link and shows one button: the change itself happens
 * when the button is pressed.
 */
export default async function NewsletterPage({
  searchParams,
}: PageProps<'/[locale]/newsletter/unsubscribe'>) {
  await getLocale()
  const raw = (await searchParams).token
  const token = typeof raw === 'string' ? raw : ''
  const email = readToken(token, 'unsubscribe', env.PAYLOAD_SECRET, new Date())
  const t = await getTranslations('Newsletter')

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-section">
        <Breadcrumb items={[{ label: t('unsubscribe.title') }]} />
        {email ? (
          <div className="mt-6 flex max-w-[34em] flex-col gap-6">
            <h1 className="font-display text-[clamp(34px,4.2vw,58px)] leading-[1.1] font-normal ar:leading-[1.3]">
              {t('unsubscribe.title')}
            </h1>
            <p className="text-lg">
              {t.rich('unsubscribe.text', { email, bdi: () => <bdi dir="ltr">{email}</bdi> })}
            </p>
            <NextIntlClientProvider messages={{ Newsletter: { error: t.raw('error') } }}>
              <TokenForm
                action={unsubscribeNewsletter}
                token={token}
                button={t('unsubscribe.button')}
                done={{ title: t('unsubscribe.done.title'), text: t('unsubscribe.done.text') }}
              />
            </NextIntlClientProvider>
          </div>
        ) : (
          <div className="mt-6 flex max-w-[34em] flex-col items-start gap-4">
            <h1 className="font-display text-[clamp(34px,4.2vw,58px)] leading-[1.1] font-normal ar:leading-[1.3]">
              {t('invalid.title')}
            </h1>
            <p className="text-lg">{t('invalid.text')}</p>
            <ButtonLink href="/blog" variant="secondary">
              {t('invalid.link')}
            </ButtonLink>
          </div>
        )}
      </section>
    </SiteShell>
  )
}
