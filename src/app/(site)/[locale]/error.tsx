'use client'

import { useLocale, useTranslations } from 'next-intl'

import { Logo } from '@/components/brand/Logo'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Link } from '@/i18n/navigation'

/**
 * A page that failed while rendering (the 500), in the visitor's language. It replaces the page,
 * header and footer included (they belong to the page), so it carries its own small frame: the
 * logo back home, a retry, and the way to the courses or to the contact page.
 */
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('ServerError')
  const locale = useLocale()

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <div className="mx-auto max-w-[1248px] px-page py-[18px]">
        <Link href="/" aria-label={t('home')} className="inline-block">
          <Logo variant={locale === 'ar' ? 'arabic' : 'latin'} className="h-[46px]" />
        </Link>
      </div>
      <section className="mx-auto flex max-w-[1248px] flex-col items-center gap-6 px-page py-section text-center">
        <h1 className="max-w-[14em] text-h1 leading-[1.1] ar:leading-[1.3]">{t('title')}</h1>
        <p className="max-w-[30em] text-xl text-muted">{t('text')}</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <Button onClick={reset}>{t('retry')}</Button>
          <ButtonLink href="/courses" variant="secondary">
            {t('courses')}
          </ButtonLink>
        </div>
        <Link href="/contact" className="underline underline-offset-[6px]">
          {t('contact')}
        </Link>
      </section>
    </main>
  )
}
