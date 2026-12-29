import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { FaqList } from '@/components/site/home/FaqSection'
import { filled, rows } from '@/components/site/home/text'
import { MAX_PLANS, PlanGrid } from '@/components/site/pricing/PlanGrid'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { EmptyState } from '@/components/site/States'
import { track } from '@/components/site/track'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getFaqs, getPackages, getPricing } from '@/data/content'
import { getPublicSettings } from '@/data/settings'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/pricing' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Pricing')
  const pricing = await getPricing(locale)
  return {
    title: filled(pricing.seo?.title, t('metaTitle')),
    description: filled(pricing.seo?.description, t('metaDescription')),
    alternates: {
      canonical: localizedPath('/pricing', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

type Item = { title: string; text: string }

function Points({ title, items }: { title: string; items: Item[] }) {
  return (
    <div className="min-w-0 flex-[1_1_300px]">
      <h2 className="mb-6 font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
        {title}
      </h2>
      <ul>
        {items.map((item, index) => (
          <li key={index} className="flex flex-col gap-1 border-t border-line py-5">
            <h3 className="font-display text-[22px] leading-[1.4] font-medium">{item.title}</h3>
            <p className="text-muted">{item.text}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * The pricing page (plan 14): the trial lesson first, then up to three packages with the total,
 * the price of one lesson (computed), the lesson length and the validity; what is and is not
 * included, the rescheduling rule, the family discount when the setting is on, and the
 * questions about payment. No screen in the design: the packages are the home page's cards, the
 * rest its section layouts. Prices are text in the HTML. Static.
 */
export default async function PricingPage() {
  const locale = await pageLocale()
  const t = await getTranslations('Pricing')
  const shell = await getTranslations('Shell')
  const [pricing, packages, faqs, settings] = await Promise.all([
    getPricing(locale),
    getPackages(locale),
    getFaqs(locale, { topic: 'payment' }),
    getPublicSettings(),
  ])
  const original = (key: string) => t.raw(key) as Item[]
  const { familyDiscount } = settings

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(40px,5vw,72px)]">
        <Breadcrumb items={[{ label: filled(pricing.hero?.title, t('title')) }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {filled(pricing.hero?.title, t('title'))}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">
          {filled(pricing.hero?.lead, t('lead'))}
        </p>
      </section>

      {settings.trialEnabled && (
        <section className="bg-gold-pale">
          <div className="mx-auto flex max-w-[1248px] flex-wrap items-center justify-between gap-x-16 gap-y-6 px-page py-[clamp(32px,4vw,56px)]">
            <div className="flex min-w-0 flex-[2_1_360px] flex-col gap-3">
              <h2 className="font-display text-[clamp(28px,3vw,40px)] leading-[1.2] font-normal ar:leading-[1.4]">
                {filled(pricing.trial?.title, t('trial.title'))}
              </h2>
              <p className="max-w-[38em] text-lg">{filled(pricing.trial?.text, t('trial.text'))}</p>
            </div>
            <ButtonLink
              href="/book"
              data-main-action
              {...track('book', { location: 'pricing-trial' })}
            >
              {shell('book')}
            </ButtonLink>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1248px] px-page py-section">
        <h2 className="mb-12 font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {t('plans.title')}
        </h2>
        {packages.length ? (
          <PlanGrid packages={packages.slice(0, MAX_PLANS)} locale={locale} />
        ) : (
          <EmptyState
            title={t('plans.empty.title')}
            text={t('plans.empty.text')}
            action={<ButtonLink href="/book">{shell('book')}</ButtonLink>}
          />
        )}
        {familyDiscount.enabled && familyDiscount.percent > 0 && (
          <div className="mt-12 border-t border-line pt-6">
            <h3 className="font-display text-2xl leading-[1.3] font-medium">{t('family.title')}</h3>
            <p className="mt-2 text-muted">
              {t('family.text', { percent: familyDiscount.percent, members: familyDiscount.from })}
            </p>
          </div>
        )}
      </section>

      <section className="bg-white">
        <div className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-14 px-page py-section">
          <Points
            title={filled(pricing.included?.title, t('included.title'))}
            items={rows(pricing.included?.items, original('included.items'))}
          />
          <Points
            title={filled(pricing.notIncluded?.title, t('notIncluded.title'))}
            items={rows(pricing.notIncluded?.items, original('notIncluded.items'))}
          />
        </div>
      </section>

      <section className="mx-auto max-w-[1248px] px-page py-section">
        <div className="flex max-w-[40em] flex-col items-start gap-4">
          <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
            {filled(pricing.policy?.title, t('policy.title'))}
          </h2>
          <p className="text-lg">
            {settings.rescheduleNoticeHours != null
              ? t('policy.text', { hours: settings.rescheduleNoticeHours })
              : t('policy.textNoHours')}
          </p>
          <Link href="/terms">{t('policy.link')}</Link>
        </div>
      </section>

      <FaqList title={t('faq.title')} faqs={faqs} />
    </SiteShell>
  )
}
