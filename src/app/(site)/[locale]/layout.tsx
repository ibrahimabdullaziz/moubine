import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import * as rootParams from 'next/root-params'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages, getTranslations } from 'next-intl/server'

import { JsonLd } from '@/components/site/seo/JsonLd'
import { hasPublishedPlaceholders } from '@/data/content'
import { getPublicSettings } from '@/data/settings'
import { organizationGraph } from '@/domain/content/schema'
import { COLORS } from '@/design/colors'
import { siteFontVariables } from '@/design/fonts'
import { env } from '@/env'
import { directionOf, isLocale, LOCALES } from '@/i18n/locales'

import '../globals.css'

// One static copy of every page per language.
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export const viewport: Viewport = {
  themeColor: COLORS.green,
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Site')
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_SITE_URL),
    title: t('name'),
    description: t('description'),
    // Files in public/, built from docs/design/logo by `pnpm brand:assets`.
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      apple: '/apple-touch-icon.png',
    },
    manifest: '/manifest.webmanifest',
    // Default share image. A page that sets its own `openGraph` must list the image again:
    // Next replaces the whole `openGraph` object instead of merging it.
    openGraph: {
      siteName: t('fullName'),
      images: [{ url: '/og.png', width: 1200, height: 630, alt: t('ogImageAlt') }],
    },
    // Starter content (plan 09) published somewhere: keep the whole site out of search engines.
    // A page that sets its own `robots` must keep this rule (plan 28).
    ...((await hasPublishedPlaceholders()) && { robots: { index: false, follow: false } }),
  }
}

export default async function SiteLayout({ children }: LayoutProps<'/[locale]'>) {
  // `[locale]` also catches unknown first segments such as `/robots-old.txt`.
  const locale = await rootParams.locale()
  if (!isLocale(locale)) notFound()
  const t = await getTranslations('Shell')
  const { ServerError } = await getMessages()
  const site = await getTranslations('Site')
  const settings = await getPublicSettings()

  return (
    <html lang={locale} dir={directionOf(locale)} className={siteFontVariables}>
      <body>
        <JsonLd
          data={organizationGraph({
            siteUrl: env.NEXT_PUBLIC_SITE_URL,
            locale,
            name: site('fullName'),
            description: site('description'),
            logoUrl: `${env.NEXT_PUBLIC_SITE_URL}/apple-touch-icon.png`,
            whatsappNumber: settings.whatsappNumber,
            sameAs: settings.social,
          })}
        />
        {/* First stop of the keyboard on every page; the target is SiteShell's <main>. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-pill focus:bg-paper focus:px-5 focus:py-3 focus:text-green"
        >
          {t('skip')}
        </a>
        {/* The locale, for next-intl's Link in client components, and the error page's text
            (error.tsx is a client component). Other client components get their text as props,
            or from a provider scoped to their namespace. */}
        <NextIntlClientProvider messages={{ ServerError }}>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
