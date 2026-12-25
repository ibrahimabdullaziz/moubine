import { getTranslations } from 'next-intl/server'

import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/i18n/navigation'

import { SiteShell } from './SiteShell'

/**
 * The 404 page inside the site frame, in the visitor's language: the way on is the courses or a
 * message on WhatsApp. Rendered by `[locale]/not-found.tsx`.
 */
export async function NotFoundPage() {
  const t = await getTranslations('NotFound')
  const shell = await getTranslations('Shell')

  return (
    <SiteShell page={{ pathname: '/' }} tone="light" suggestion={false}>
      <section className="mx-auto flex max-w-[1248px] flex-col items-center gap-6 px-page py-section text-center">
        <h1 className="max-w-[14em] text-h1 leading-[1.1] ar:leading-[1.3]">{t('title')}</h1>
        <p className="max-w-[30em] text-xl text-muted">{t('text')}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <ButtonLink href="/courses" data-main-action>
            {t('courses')}
          </ButtonLink>
          <WhatsAppLink tracking={track('whatsapp', { location: 'not-found' })}>
            {shell('whatsapp')}
          </WhatsAppLink>
        </div>
        <Link href="/" className="underline underline-offset-[6px]">
          {t('home')}
        </Link>
      </section>
    </SiteShell>
  )
}
