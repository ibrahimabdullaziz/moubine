import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { PostCard } from '@/components/site/Cards'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { EmptyState } from '@/components/site/States'
import { NewsletterSection } from '@/components/site/newsletter/NewsletterSection'
import { ButtonLink } from '@/components/ui/Button'
import { getResources } from '@/data/content'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/resources' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Resources')
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical: localizedPath('/resources', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * The free resources (plan 16): sheets, cards and trackers, each with its own page and the
 * download inside it. Only resources open to everyone are listed: the registered and subscriber
 * levels exist in the panel but are not served yet. No e-mail is asked for a download. Static.
 */
export default async function ResourcesPage() {
  const locale = await pageLocale()
  const t = await getTranslations('Resources')
  const shell = await getTranslations('Shell')
  const resources = (await getResources(locale)).filter((resource) => resource.slug)

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(32px,4vw,56px)]">
        <Breadcrumb items={[{ label: t('title') }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {t('title')}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">{t('lead')}</p>
      </section>
      <section className="mx-auto max-w-[1248px] px-page pb-section">
        {resources.length ? (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-x-16">
            {resources.map((resource) => (
              <PostCard
                key={resource.id}
                href={{ pathname: '/resources/[slug]', params: { slug: resource.slug! } }}
                topic={t(`types.${resource.type}`)}
                title={resource.title}
                excerpt={resource.description}
                headingLevel={2}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title={t('empty.title')}
            text={t('empty.text')}
            action={<ButtonLink href="/courses">{shell('nav.courses')}</ButtonLink>}
          />
        )}
      </section>
      <NewsletterSection idPrefix="resources-newsletter" />
    </SiteShell>
  )
}
