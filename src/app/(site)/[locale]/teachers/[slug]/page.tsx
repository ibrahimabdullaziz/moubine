import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { filled } from '@/components/site/home/text'
import { JsonLd } from '@/components/site/seo/JsonLd'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { TeacherBody } from '@/components/site/teachers/TeacherBody'
import { TeacherHero } from '@/components/site/teachers/TeacherHero'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import { getRedirect, getSubjects, getTeacher, getTeachers } from '@/data/content'
import { profilePage } from '@/domain/content/schema'
import { shownQualifications } from '@/domain/content/teacherPage'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { isLocale, LOCALES, type Locale } from '@/i18n/locales'
import type { Teacher } from '@/payload-types'

type Params = PageProps<'/[locale]/teachers/[slug]'>['params']

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  const teachers = await getTeachers(params.locale)
  return teachers.flatMap((teacher) => (teacher.slug ? [{ slug: teacher.slug }] : []))
}

/** The teacher of this address; an old slug follows its redirect, anything else is a 404. */
async function loadTeacher(params: Params): Promise<{ teacher: Teacher; locale: Locale }> {
  const { locale, slug } = await params
  if (!isLocale(locale)) notFound()
  const teacher = await getTeacher(locale, slug)
  if (teacher) return { teacher, locale }
  const found = await getRedirect(localizedPath('/teachers/[slug]', locale, slug))
  if (found) {
    if (found.type === '302') redirect(found.to)
    permanentRedirect(found.to)
  }
  notFound()
}

/** A teacher's name is the same in every language, so is the address: one slug for each. */
function localizedPage(teacher: Teacher): LocalizedPage {
  return {
    pathname: '/teachers/[slug]',
    slugs: Object.fromEntries(LOCALES.map((locale) => [locale, teacher.slug])),
    publishedLocales: teacher.publishedLocales,
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { teacher, locale } = await loadTeacher(params)
  const t = await getTranslations('Teachers')
  const values = { name: teacher.name, role: t(`role.${teacher.gender}`) }
  return {
    title: filled(teacher.seo?.title, t('page.metaTitle', values)),
    description: filled(teacher.seo?.description, t('page.metaDescription', values)),
    alternates: {
      canonical: localizedPath('/teachers/[slug]', locale, teacher.slug!),
      languages: hreflangLinks(localizedPage(teacher), env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * A teacher's page (plan 13): who they are, the degrees the institute has seen the proof of, and
 * the two ways to go on, booking the trial lesson or asking a question on WhatsApp. The question
 * goes to the institute's number, never the teacher's own. Static; a new teacher renders on the
 * first visit.
 *
 * Their next free times come with the booking engine (plan 18); until then the booking button
 * leads to the screen that shows them.
 */
export default async function TeacherPage({ params }: { params: Params }) {
  const { teacher, locale } = await loadTeacher(params)
  const t = await getTranslations('Teachers')
  const shell = await getTranslations('Shell')
  const [teachers, published] = await Promise.all([getTeachers(locale), getSubjects(locale)])
  const chosen = new Set(
    (teacher.subjects ?? []).map((subject) => (typeof subject === 'object' ? subject.id : subject)),
  )
  const subjects = published.flatMap((subject) =>
    chosen.has(subject.id) && subject.slug
      ? [{ id: subject.id, name: subject.name, slug: subject.slug }]
      : [],
  )
  const slug = teacher.slug!

  return (
    <SiteShell page={localizedPage(teacher)} tone="light">
      <JsonLd
        data={profilePage({
          siteUrl: env.NEXT_PUBLIC_SITE_URL,
          url: env.NEXT_PUBLIC_SITE_URL + localizedPath('/teachers/[slug]', locale, slug),
          locale,
          name: teacher.name,
          jobTitle: teacher.headline,
        })}
      />
      <TeacherHero
        teacher={teacher}
        subjects={subjects}
        // With one teacher the list is only a redirect to this page: no crumb for it.
        crumbs={
          teachers.length > 1
            ? [{ label: shell('nav.teachers'), href: '/teachers' }, { label: teacher.name }]
            : [{ label: teacher.name }]
        }
        actions={
          <>
            <ButtonLink
              href="/book"
              data-main-action
              {...track('book', { location: 'teacher-hero', teacher: slug })}
            >
              {shell('book')}
            </ButtonLink>
            <WhatsAppLink
              message={t.raw('page.askMessage') as string}
              data={{ name: teacher.name }}
              tracking={track('whatsapp', { location: 'teacher-hero', teacher: slug })}
            >
              {t('page.ask')}
            </WhatsAppLink>
          </>
        }
      />
      <TeacherBody
        teacher={teacher}
        qualifications={shownQualifications(teacher.qualifications)}
        locale={locale}
      />
    </SiteShell>
  )
}
