import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getLocale, getTranslations } from 'next-intl/server'

import { SiteShell } from '@/components/site/shell/SiteShell'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { EmptyState } from '@/components/site/States'
import { TeacherFilters } from '@/components/site/teachers/TeacherFilters'
import { TeacherList } from '@/components/site/teachers/TeacherList'
import { teacherHref } from '@/components/site/teachers/links'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getTeachers } from '@/data/content'
import { gendersOf, hasSingleTeacher, parseGenderFilter } from '@/domain/content/teacherPage'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/teachers' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Teachers.list')
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    // A filtered list is the same page for search engines.
    alternates: {
      canonical: localizedPath('/teachers', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * The teachers (plan 13). With one active teacher there is nothing to choose: the address sends
 * to their page with a temporary 307, because it stops being true the day a second one joins.
 * With several, the list appears by itself, and a filter for teachers or women teachers once
 * both exist. No code changes when a teacher is added: it all follows the active teachers.
 *
 * The page reads `searchParams` for that filter, so it renders on each request, from the tagged
 * cache (no database read), like the course list.
 */
export default async function TeachersPage({ searchParams }: PageProps<'/[locale]/teachers'>) {
  const locale = await pageLocale()
  const [teachers, params] = await Promise.all([getTeachers(locale), searchParams])

  if (hasSingleTeacher(teachers)) {
    const href = teacherHref(teachers[0]!)
    if (href) redirect(localizedPath(href.pathname, locale, href.params.slug))
  }

  const t = await getTranslations('Teachers.list')
  const shell = await getTranslations('Shell')
  const genders = gendersOf(teachers)
  const gender = genders.length > 1 ? parseGenderFilter(params, locale) : undefined
  const shown = gender ? teachers.filter((teacher) => teacher.gender === gender) : teachers

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(40px,5vw,72px)]">
        <Breadcrumb items={[{ label: shell('nav.teachers') }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {t('title')}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">{t('lead')}</p>
        {genders.length > 1 && (
          <div className="mt-10">
            <TeacherFilters current={gender} genders={genders} locale={locale} />
          </div>
        )}
      </section>
      <section className="mx-auto max-w-[1248px] px-page pb-section">
        {shown.length ? (
          <TeacherList teachers={shown} />
        ) : (
          <EmptyState
            title={teachers.length ? t('empty.title') : t('none.title')}
            text={teachers.length ? t('empty.text') : t('none.text')}
            action={
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <ButtonLink href="/book" data-main-action>
                  {shell('book')}
                </ButtonLink>
                {gender && <Link href="/teachers">{t('empty.reset')}</Link>}
              </div>
            }
          />
        )}
      </section>
    </SiteShell>
  )
}
