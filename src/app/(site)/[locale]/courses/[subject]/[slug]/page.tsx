import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'

import { CourseExtras } from '@/components/site/courses/CourseExtras'
import { CourseFacts } from '@/components/site/courses/CourseFacts'
import { CourseOutcomes } from '@/components/site/courses/CourseOutcomes'
import { CourseRelated } from '@/components/site/courses/CourseRelated'
import { CourseSyllabus } from '@/components/site/courses/CourseSyllabus'
import { PageHero } from '@/components/site/courses/PageHero'
import { FaqList } from '@/components/site/home/FaqSection'
import { pickTeacher } from '@/components/site/home/pick'
import { PricingSection } from '@/components/site/home/PricingSection'
import { TeacherSection } from '@/components/site/home/TeacherSection'
import { filled } from '@/components/site/home/text'
import { PriceTag } from '@/components/site/PriceTag'
import { JsonLd } from '@/components/site/seo/JsonLd'
import { SiteShell } from '@/components/site/shell/SiteShell'
import { track } from '@/components/site/track'
import { WhatsAppLink } from '@/components/site/WhatsAppLink'
import { ButtonLink } from '@/components/ui/Button'
import {
  getArchivedCourse,
  getCourse,
  getCourses,
  getCourseSlugs,
  getHome,
  getPackages,
  getPosts,
  getRedirect,
  getTeachers,
} from '@/data/content'
import { lowestLessonPrice, packagesForSubject, relatedCourses } from '@/domain/content/coursePage'
import { courseNode } from '@/domain/content/schema'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { isLocale, type Locale } from '@/i18n/locales'
import type { Course, Faq, Subject } from '@/payload-types'

type Params = PageProps<'/[locale]/courses/[subject]/[slug]'>['params']

/** Every published course of this language, built ahead; a new one renders on its first visit. */
export async function generateStaticParams({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) return []
  const courses = await getCourses(params.locale)
  return courses.flatMap((course) => {
    const subject = typeof course.subject === 'object' ? course.subject?.slug : null
    return course.slug && subject ? [{ subject, slug: course.slug }] : []
  })
}

/**
 * The course of this address, or the way out: an archived course goes to its subject's page, a
 * course found under another subject goes to its own address, an old slug follows the redirect
 * made when it changed (plan 07), and anything else is a 404.
 */
async function loadCourse(params: Params): Promise<{ course: Course; locale: Locale }> {
  const { locale, subject, slug } = await params
  if (!isLocale(locale)) notFound()
  const course = await getCourse(locale, slug)
  const subjectDoc = course && typeof course.subject === 'object' ? course.subject : null
  if (course && subjectDoc?.slug) {
    if (subjectDoc.slug !== subject) {
      permanentRedirect(
        localizedPath('/courses/[subject]/[slug]', locale, { subject: subjectDoc.slug, slug }),
      )
    }
    return { course, locale }
  }
  const archived = await getArchivedCourse(locale, slug)
  const archivedSubject =
    archived && typeof archived.subject === 'object' ? archived.subject?.slug : null
  if (archivedSubject)
    permanentRedirect(localizedPath('/courses/[subject]', locale, archivedSubject))
  const found = await getRedirect(
    localizedPath('/courses/[subject]/[slug]', locale, { subject, slug }),
  )
  if (found) {
    if (found.type === '302') redirect(found.to)
    permanentRedirect(found.to)
  }
  notFound()
}

async function localizedPage(course: Course): Promise<LocalizedPage> {
  const subject = course.subject as Subject
  return {
    pathname: '/courses/[subject]/[slug]',
    slugs: await getCourseSlugs(course.id, subject.id),
    publishedLocales: course.publishedLocales,
  }
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { course, locale } = await loadCourse(params)
  const t = await getTranslations('Courses.course')
  const subject = course.subject as Subject
  return {
    title: filled(course.seo?.title, t('metaTitle', { title: course.title })),
    description: filled(course.seo?.description, course.summary),
    alternates: {
      canonical: localizedPath('/courses/[subject]/[slug]', locale, {
        subject: subject.slug!,
        slug: course.slug!,
      }),
      languages: hreflangLinks(await localizedPage(course), env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * A course page (plan 12, Course.html): the hero, the facts strip, what you will be able to do
 * with the card to start, the syllabus; then, when the panel has them, the course's own text,
 * what it expects, the teacher, the packages for its subject and its own questions; and "Et
 * après ?" with related articles. The sections missing from the design reuse the home page's.
 */
export default async function CoursePage({ params }: { params: Params }) {
  const { course, locale } = await loadCourse(params)
  const t = await getTranslations('Courses.course')
  const nav = await getTranslations('Shell.nav')
  const subject = course.subject as Subject
  const [page, home, courses, packages, teachers, posts] = await Promise.all([
    localizedPage(course),
    getHome(locale),
    getCourses(locale),
    getPackages(locale),
    getTeachers(locale),
    getPosts(locale, { course: course.id, limit: 2 }),
  ])
  const fitting = packagesForSubject(packages, subject.id)
  const price = lowestLessonPrice(fitting)
  const bookHref = { pathname: '/book' as const, query: { course: course.slug! } }
  const faqs = (course.faqs ?? []).filter((faq): faq is Faq => typeof faq === 'object' && !!faq)

  return (
    <SiteShell
      page={page}
      tone="dark"
      stickyBooking={{
        href: bookHref,
        price: (
          <PriceTag
            size="sm"
            locale={locale}
            cents={price?.cents ?? null}
            placeholder={t('start.pricePlaceholder')}
            className="text-[26px]"
          />
        ),
      }}
    >
      <JsonLd
        data={courseNode({
          siteUrl: env.NEXT_PUBLIC_SITE_URL,
          url:
            env.NEXT_PUBLIC_SITE_URL +
            localizedPath('/courses/[subject]/[slug]', locale, {
              subject: subject.slug!,
              slug: course.slug!,
            }),
          locale,
          name: course.title,
          description: course.summary,
        })}
      />
      <PageHero
        crumbs={[
          { label: nav('courses'), href: '/courses' },
          {
            label: subject.name,
            href: { pathname: '/courses/[subject]', params: { subject: subject.slug! } },
          },
          { label: course.title },
        ]}
        title={course.title}
        lead={course.summary}
        archText={course.archText || subject.archWord}
        actions={
          <>
            <ButtonLink
              href={bookHref}
              tone="dark"
              data-main-action
              {...track('book', { location: 'course-hero', course: course.slug! })}
            >
              {(await getTranslations('Shell'))('book')}
            </ButtonLink>
            <WhatsAppLink
              tone="dark"
              message={t.raw('askMessage') as string}
              data={{ course: course.title }}
              tracking={track('whatsapp', { location: 'course-hero', course: course.slug! })}
            >
              {t('ask')}
            </WhatsAppLink>
          </>
        }
      />
      <CourseFacts course={course} />
      <CourseOutcomes course={course} price={price} bookHref={bookHref} locale={locale} />
      <CourseSyllabus course={course} />
      <CourseExtras course={course} locale={locale} />
      <TeacherSection home={home} teacher={pickTeacher(home, teachers)} />
      <PricingSection home={home} packages={fitting} locale={locale} />
      <FaqList title={t('faqTitle')} faqs={faqs} />
      {/* Paper and white alternate: after the packages (paper), white unless the questions are. */}
      <CourseRelated
        courses={relatedCourses(course, courses)}
        posts={posts.docs}
        tone={faqs.length ? 'paper' : 'white'}
      />
    </SiteShell>
  )
}
