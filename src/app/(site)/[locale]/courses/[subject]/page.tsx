import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { CourseGrid } from '@/components/site/courses/CourseGrid'
import { PageHero } from '@/components/site/courses/PageHero'
import { filled } from '@/components/site/home/text'
import { hasRichText, RichText } from '@/components/site/RichText'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { EmptyState } from '@/components/site/States'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { getCourses, getRedirect, getSubject, getSubjects, getSubjectSlugs } from '@/data/content'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { isLocale, type Locale } from '@/i18n/locales'
import type { Subject } from '@/payload-types'

type Params = PageProps<'/[locale]/courses/[subject]'>['params']

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  const subjects = await getSubjects(params.locale)
  return subjects.flatMap((subject) => (subject.slug ? [{ subject: subject.slug }] : []))
}

/** The subject of this address; an old slug follows its redirect, anything else is a 404. */
async function loadSubject(params: Params): Promise<{ subject: Subject; locale: Locale }> {
  const { locale, subject: slug } = await params
  if (!isLocale(locale)) notFound()
  const subject = await getSubject(locale, slug)
  if (subject) return { subject, locale }
  const found = await getRedirect(localizedPath('/courses/[subject]', locale, slug))
  if (found) {
    if (found.type === '302') redirect(found.to)
    permanentRedirect(found.to)
  }
  notFound()
}

async function localizedPage(subject: Subject): Promise<LocalizedPage> {
  return {
    pathname: '/courses/[subject]',
    slugs: await getSubjectSlugs(subject.id),
    publishedLocales: subject.publishedLocales,
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { subject, locale } = await loadSubject(params)
  const t = await getTranslations('Courses')
  return {
    title: filled(subject.seo?.title, t('subject.metaTitle', { name: subject.name })),
    description: filled(
      subject.seo?.description,
      filled(subject.description, t('list.metaDescription')),
    ),
    alternates: {
      canonical: localizedPath('/courses/[subject]', locale, subject.slug!),
      languages: hreflangLinks(await localizedPage(subject), env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * A subject's page (plan 12): no screen in the design, so it is the course page's hero, the
 * course rows of the home page, and the subject's own text from the panel under them. Static;
 * a new subject renders on its first visit.
 */
export default async function SubjectPage({ params }: { params: Params }) {
  const { subject, locale } = await loadSubject(params)
  const t = await getTranslations('Courses')
  const shell = await getTranslations('Shell')
  const [page, courses] = await Promise.all([
    localizedPage(subject),
    getCourses(locale, { subject: subject.id }),
  ])

  return (
    <SiteShell page={page} tone="dark">
      <PageHero
        crumbs={[{ label: shell('nav.courses'), href: '/courses' }, { label: subject.name }]}
        title={subject.name}
        lead={subject.description}
        archText={subject.archWord}
        actions={
          <>
            <ButtonLink
              href="/book"
              tone="dark"
              data-main-action
              {...track('book', { location: 'subject-hero', subject: subject.slug! })}
            >
              {shell('book')}
            </ButtonLink>
            <WhatsAppLink
              tone="dark"
              tracking={track('whatsapp', { location: 'subject-hero', subject: subject.slug! })}
            >
              {shell('whatsapp')}
            </WhatsAppLink>
          </>
        }
      />
      <section className="mx-auto max-w-[1248px] px-page py-section">
        <h2 className="mb-9 font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {t('list.title')}
        </h2>
        {courses.length ? (
          <CourseGrid courses={courses} />
        ) : (
          <EmptyState
            title={t('subject.empty.title')}
            text={t('subject.empty.text')}
            action={<ButtonLink href="/book">{shell('book')}</ButtonLink>}
          />
        )}
      </section>
      {hasRichText(subject.body) && (
        <section className="bg-white">
          <div className="mx-auto max-w-[1248px] px-page py-section">
            <RichText data={subject.body} locale={locale} className="mx-auto" />
          </div>
        </section>
      )}
    </SiteShell>
  )
}
