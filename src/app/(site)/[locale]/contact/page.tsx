import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import { ContactForm } from '@/components/site/contact/ContactForm'
import { QrCode } from '@/components/site/contact/QrCode'
import { WhatsAppFrom } from '@/components/site/contact/WhatsAppFrom'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { getPublicSettings } from '@/data/settings'
import { getSettingsTexts } from '@/data/contact'
import { turnstileEnabled } from '@/data/turnstile'
import { buildWhatsAppUrl } from '@/domain/messages/whatsapp'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/contact' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Contact')
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical: localizedPath('/contact', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * The contact page (plan 15): WhatsApp first, as a big button with the number written next to it
 * and the reply hours, then on a computer a QR code that opens the same chat from a phone, then
 * the form for visitors who prefer e-mail. Static: the page the visitor came from (`?from=`) is
 * added to the WhatsApp message by a small script after the page loads. No screen in the design:
 * built from the same sections as the other inner pages.
 */
export default async function ContactPage() {
  const locale = await pageLocale()
  const t = await getTranslations('Contact')
  const [{ whatsappNumber }, texts] = await Promise.all([
    getPublicSettings(),
    getSettingsTexts(locale),
  ])
  const message = t('whatsapp.message')
  const qrTarget = whatsappNumber ? buildWhatsAppUrl(whatsappNumber, message) : null

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(40px,5vw,72px)]">
        <Breadcrumb items={[{ label: t('title') }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {t('title')}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">{t('lead')}</p>
      </section>

      <section className="bg-white">
        <div className="mx-auto flex max-w-[1248px] flex-wrap items-start justify-between gap-x-[88px] gap-y-12 px-page py-section">
          <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-8">
            <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
              {t('whatsapp.title')}
            </h2>
            <div>
              <WhatsAppLink
                message={message}
                size="md"
                variant="secondary"
                tracking={{
                  ...track('whatsapp', { location: 'contact' }),
                  'data-contact-whatsapp': '',
                }}
              >
                {t('whatsapp.button')}
              </WhatsAppLink>
            </div>
            <dl className="flex flex-col gap-4">
              {(
                [
                  ['numberLabel', whatsappNumber, 'numberMissing'],
                  ['hoursLabel', texts.hours, 'hoursMissing'],
                  ['replyLabel', texts.replyTime, 'replyMissing'],
                ] as const
              ).map(([label, value, missing]) => (
                <div key={label} className="flex flex-col gap-1 border-t border-line pt-4">
                  <dt className="text-base text-muted">{t(`whatsapp.${label}`)}</dt>
                  <dd className="text-lg">
                    {value ? (
                      label === 'numberLabel' ? (
                        <bdi dir="ltr">{value}</bdi>
                      ) : (
                        value
                      )
                    ) : (
                      t(`whatsapp.${missing}`)
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {qrTarget && (
            <div className="flex min-w-0 flex-[0_1_260px] flex-col gap-4 max-lg:hidden">
              <h3 className="font-display text-2xl leading-[1.3] font-medium">{t('qr.title')}</h3>
              <QrCode value={qrTarget} label={t('qr.alt')} className="size-[220px] rounded-card" />
              <p className="text-muted">{t('qr.text')}</p>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-[1248px] px-page py-section">
        <div className="mb-8 flex max-w-[40em] flex-col gap-3">
          <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
            {t('form.title')}
          </h2>
          <p className="text-lg text-muted">{t('form.text')}</p>
        </div>
        <NextIntlClientProvider messages={{ Contact: { form: t.raw('form') } }}>
          <ContactForm
            turnstileSiteKey={turnstileEnabled() ? env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined}
          />
        </NextIntlClientProvider>
      </section>
      <WhatsAppFrom phone={whatsappNumber} template={t('whatsapp.messageFrom')} />
    </SiteShell>
  )
}
