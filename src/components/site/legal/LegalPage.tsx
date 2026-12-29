import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { filled, rows } from '@/components/site/home/text'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { getLegal } from '@/data/content'
import { getPublicSettings } from '@/data/settings'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

import type { LegalDocument } from '@/globals/Legal'

type Section = { title: string; text: string }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

/** Title and description from the admin panel's search fields, else the page's own. */
export async function legalMetadata(
  document: LegalDocument,
  page: LocalizedPage & { pathname: '/legal-notice' | '/terms' | '/privacy' },
): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations(`Legal.${document}`)
  const legal = await getLegal(locale)
  return {
    title: filled(legal[document]?.seo?.title, t('metaTitle')),
    description: filled(legal[document]?.seo?.description, t('metaDescription')),
    alternates: {
      canonical: localizedPath(page.pathname, locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * One legal page (mentions légales, conditions de vente, confidentialité): a title, the version
 * and date, then numbered sections of plain text. Text comes from the admin panel, else from the
 * draft in messages/{locale}.json, where what only the client knows is in [brackets]. In the
 * terms, `{hours}` is the rescheduling notice from the settings. Static, with the whole text in
 * the HTML.
 */
export async function LegalPage({
  document,
  page,
}: {
  document: LegalDocument
  page: LocalizedPage
}) {
  const locale = await pageLocale()
  const t = await getTranslations('Legal')
  const [legal, settings] = await Promise.all([getLegal(locale), getPublicSettings()])
  const content = legal[document]
  const title = filled(content?.title, t(`${document}.title`))
  const sections = rows<Section>(content?.sections, t.raw(`${document}.sections`) as Section[])
  const hours =
    settings.rescheduleNoticeHours != null ? String(settings.rescheduleNoticeHours) : '[X]'
  const updatedOn = content?.updatedOn
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(content.updatedOn),
      )
    : null

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(32px,4vw,56px)]">
        <Breadcrumb items={[{ label: title }]} />
        <h1 className="mt-6 font-display text-[clamp(34px,4.2vw,58px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {title}
        </h1>
        <p className="mt-4 text-base text-muted">
          {t('version', { version: content?.version ?? 1 })}
          {updatedOn && ` · ${t('updated', { date: updatedOn })}`}
        </p>
      </section>

      <section className="mx-auto max-w-[1248px] px-page pb-section">
        <ol className="flex max-w-[44em] flex-col">
          {sections.map((section, index) => (
            <li key={index} className="flex flex-col gap-3 border-t border-line py-8">
              <h2 className="font-display text-[26px] leading-[1.3] font-medium">
                {section.title}
              </h2>
              {section.text
                .replaceAll('{hours}', hours)
                .split('\n')
                .filter((line) => line.trim() !== '')
                .map((line, lineIndex) => (
                  <p key={lineIndex} className="text-lg">
                    {line}
                  </p>
                ))}
            </li>
          ))}
        </ol>
      </section>
    </SiteShell>
  )
}
