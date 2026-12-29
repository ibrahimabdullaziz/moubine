import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { PostCard } from '@/components/site/Cards'
import { filled } from '@/components/site/home/text'
import { NewsletterSection } from '@/components/site/newsletter/NewsletterSection'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { buttonClasses } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getRedirect, getResource, getResources, getResourceSlugs } from '@/data/content'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { isLocale, type Locale } from '@/i18n/locales'
import type { Document, Resource } from '@/payload-types'

type Params = PageProps<'/[locale]/resources/[slug]'>['params']

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  const resources = await getResources(params.locale)
  return resources.flatMap((resource) => (resource.slug ? [{ slug: resource.slug }] : []))
}

async function loadResource(params: Params): Promise<{ resource: Resource; locale: Locale }> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const resource = await getResource(locale, slug)
  if (resource) return { resource, locale }
  const found = await getRedirect(localizedPath('/resources/[slug]', locale, slug))
  if (found) {
    if (found.type === '302') redirect(found.to)
    permanentRedirect(found.to)
  }
  notFound()
}

async function localizedPage(resource: Resource): Promise<LocalizedPage> {
  return {
    pathname: '/resources/[slug]',
    slugs: await getResourceSlugs(resource.id),
    publishedLocales: resource.publishedLocales,
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { resource, locale } = await loadResource(params)
  const t = await getTranslations('Resources.page')
  return {
    title: filled(resource.seo?.title, t('metaTitle', { title: resource.title })),
    description: filled(resource.seo?.description, resource.description),
    alternates: {
      canonical: localizedPath('/resources/[slug]', locale, resource.slug!),
      languages: hreflangLinks(await localizedPage(resource), env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

function fileSize(bytes: number | null | undefined, locale: Locale): string | null {
  if (!bytes) return null
  const mega = bytes >= 1024 * 1024
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: mega ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: mega ? 1 : 0,
  }).format(mega ? bytes / (1024 * 1024) : Math.max(1, bytes / 1024))
}

/**
 * A free resource (plan 16): its own page that says what it is, who it is for and how big the
 * file is, with the download button inside. The file is a plain link: no form, no e-mail, no
 * script. The newsletter below is a separate choice. Static.
 */
export default async function ResourcePage({ params }: { params: Params }) {
  const { resource, locale } = await loadResource(params)
  const t = await getTranslations('Resources')
  const labels = await getTranslations('CourseLabels')
  const [page, all] = await Promise.all([localizedPage(resource), getResources(locale)])
  const file = typeof resource.file === 'object' ? (resource.file as Document) : null
  const subject = typeof resource.subject === 'object' ? resource.subject : null
  const size = fileSize(file?.filesize, locale)
  const others = all.filter((other) => other.id !== resource.id && other.slug).slice(0, 2)

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(40px,5vw,72px)]">
        <Breadcrumb
          items={[{ label: t('title'), href: '/resources' }, { label: resource.title }]}
        />
        <h1 className="mt-6 max-w-[20em] font-display text-[clamp(34px,4.6vw,62px)] leading-[1.12] font-normal text-balance ar:leading-[1.35]">
          {resource.title}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl">{resource.description}</p>
        <dl className="mt-8 flex flex-wrap gap-x-12 gap-y-4">
          <div>
            <dt className="text-base text-muted">{t('page.type')}</dt>
            <dd className="text-lg">
              {t(`types.${resource.type}`)}
              {size && (
                <>
                  {' '}
                  · <bdi>{size}</bdi>
                </>
              )}
            </dd>
          </div>
          {subject && (
            <div>
              <dt className="text-base text-muted">{t('page.subject')}</dt>
              <dd className="text-lg">{subject.name}</dd>
            </div>
          )}
          {resource.level && (
            <div>
              <dt className="text-base text-muted">{t('page.level')}</dt>
              <dd className="text-lg">{labels(`level.${resource.level}`)}</dd>
            </div>
          )}
        </dl>
        {file?.url && (
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href={file.url}
              download
              data-main-action
              className={buttonClasses({ variant: 'primary' })}
            >
              {t('page.download')}
            </a>
            <p className="text-muted">{t('page.free')}</p>
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section className="mx-auto max-w-[1248px] px-page pb-section">
          <h2 className="mb-6 font-display text-[clamp(28px,2.6vw,36px)] leading-[1.25] font-normal ar:leading-[1.4]">
            {t('page.moreTitle')}
          </h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-x-16">
            {others.map((other) => (
              <PostCard
                key={other.id}
                href={{ pathname: '/resources/[slug]', params: { slug: other.slug! } }}
                topic={t(`types.${other.type}`)}
                title={other.title}
                excerpt={other.description}
              />
            ))}
          </div>
          <p className="mt-8">
            <Link href="/resources">{t('page.back')}</Link>
          </p>
        </section>
      )}
      <NewsletterSection idPrefix="resource-newsletter" />
    </SiteShell>
  )
}
