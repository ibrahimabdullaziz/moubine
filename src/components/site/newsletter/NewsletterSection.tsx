import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'

import { turnstileEnabled } from '@/data/turnstile'
import { env } from '@/env'

import { NewsletterForm } from './NewsletterForm'

/**
 * The sign-up block (plan 16): a title, one sentence, the form. It is a separate choice from
 * downloading or reading: nothing on the site asks for an e-mail address to give access.
 */
export async function NewsletterSection({ idPrefix }: { idPrefix?: string }) {
  const t = await getTranslations('Newsletter')
  return (
    <section className="bg-white">
      <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-24 gap-y-8 px-page py-section">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-3">
          <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
            {t('title')}
          </h2>
          <p className="max-w-[30em] text-lg text-muted">{t('text')}</p>
        </div>
        <div className="min-w-0 flex-[1.2_1_340px]">
          <NextIntlClientProvider
            messages={{
              Newsletter: {
                email: t.raw('email'),
                consent: t.raw('consent'),
                submit: t.raw('submit'),
                sending: t.raw('sending'),
                honeypot: t.raw('honeypot'),
                errors: t.raw('errors'),
                success: t.raw('success'),
              },
            }}
          >
            <NewsletterForm
              idPrefix={idPrefix}
              turnstileSiteKey={turnstileEnabled() ? env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined}
            />
          </NextIntlClientProvider>
        </div>
      </div>
    </section>
  )
}
