import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { AUDIENCES, LEVELS } from '@/collections/options'
import { CourseFilters } from '@/components/site/courses/CourseFilters'
import { CourseGrid } from '@/components/site/courses/CourseGrid'
import { courseHref } from '@/components/site/courses/links'
import { JsonLd } from '@/components/site/seo/JsonLd'
import { Breadcrumb } from '@/components/site/shell/Breadcrumb'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { EmptyState } from '@/components/site/States'
import { ButtonLink } from '@/components/ui/Button'
import { Link } from '@/components/ui/Link'
import { getCourses, getSubjects } from '@/data/content'
import { filterCourses, isFiltered, parseCourseFilter } from '@/domain/content/courseFilters'
import { itemList } from '@/domain/content/schema'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'
import { getPathname } from '@/i18n/navigation'

const page: LocalizedPage = { pathname: '/courses' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Courses.list')
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    // Filtered addresses are the same page for search engines: the canonical is always /cours.
    alternates: {
      canonical: localizedPath('/courses', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * Every course (plan 12), filtered by subject, audience and level from the address. The page
 * reads `searchParams`, so it renders on each request instead of at build time: the filters must
 * work without JavaScript, and the course data itself still comes from the tagged cache, so no
 * request reaches the database. Filters only offer values some course has, so no link leads to
 * an empty list; a typed address can, and then the trial lesson is offered.
 */
export default async function CoursesPage({ searchParams }: PageProps<'/[locale]/courses'>) {
  const locale = await pageLocale()
  const t = await getTranslations('Courses.list')
  const shell = await getTranslations('Shell')
  const labels = await getTranslations('CourseLabels')
  const [subjects, courses, params] = await Promise.all([
    getSubjects(locale),
    getCourses(locale),
    searchParams,
  ])
  const withSlug = subjects.filter((subject) => subject.slug)
  const filter = parseCourseFilter(
    params,
    locale,
    withSlug.map((subject) => subject.slug!),
  )
  const shown = filterCourses(courses, filter)
  const present = (key: 'audience' | 'level', value: string) =>
    courses.some((course) => course[key] === value)

  // The list as the page shows it with no filter; a filtered address is not a different list.
  const list = itemList(
    courses.flatMap((course) => {
      const href = courseHref(course)
      return href
        ? [{ name: course.title, url: env.NEXT_PUBLIC_SITE_URL + getPathname({ href, locale }) }]
        : []
    }),
  )

  return (
    <SiteShell page={page} tone="light">
      <section className="mx-auto max-w-[1248px] px-page pt-[clamp(20px,3vw,44px)] pb-[clamp(40px,5vw,72px)]">
        <Breadcrumb items={[{ label: t('title') }]} />
        <h1 className="mt-6 font-display text-[clamp(38px,4.8vw,68px)] leading-[1.1] font-normal ar:leading-[1.3]">
          {t('title')}
        </h1>
        <p className="mt-6 max-w-[34em] text-xl text-muted">{t('lead')}</p>
        <div className="mt-10">
          <CourseFilters
            filter={filter}
            locale={locale}
            groups={{
              subject: withSlug.map((subject) => ({ value: subject.slug!, label: subject.name })),
              audience: AUDIENCES.filter((value) => present('audience', value)).map((value) => ({
                value,
                label: labels(`audience.${value}`),
              })),
              level: LEVELS.filter((value) => present('level', value)).map((value) => ({
                value,
                label: labels(`levelTitle.${value}`),
              })),
            }}
          />
        </div>
      </section>
      <section className="mx-auto max-w-[1248px] px-page pb-section">
        <p className="mb-4 text-muted">{t('count', { count: shown.length })}</p>
        {shown.length && !isFiltered(filter) ? <JsonLd data={list} /> : null}
        {shown.length ? (
          <CourseGrid courses={shown} headingLevel={2} />
        ) : (
          <EmptyState
            title={t('empty.title')}
            text={t('empty.text')}
            action={
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <ButtonLink href="/book" data-main-action>
                  {shell('book')}
                </ButtonLink>
                {isFiltered(filter) && <Link href="/courses">{t('empty.reset')}</Link>}
              </div>
            }
          />
        )}
      </section>
    </SiteShell>
  )
}
