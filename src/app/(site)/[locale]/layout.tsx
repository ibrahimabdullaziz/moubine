import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import * as rootParams from 'next/root-params'
import { getTranslations } from 'next-intl/server'

import { env } from '@/env'
import { directionOf, isLocale, LOCALES } from '@/i18n/locales'

import '../globals.css'

// One static copy of every page per language.
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Site')
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: t('name'),
    description: t('description'),
  }
}

export default async function SiteLayout({ children }: LayoutProps<'/[locale]'>) {
  // `[locale]` also catches unknown first segments such as `/robots-old.txt`.
  const locale = await rootParams.locale()
  if (!isLocale(locale)) notFound()

  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body>{children}</body>
    </html>
  )
}
