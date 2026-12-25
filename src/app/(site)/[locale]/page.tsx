import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'

import { CoursesSection } from '@/components/site/home/CoursesSection'
import { FaqSection } from '@/components/site/home/FaqSection'
import { HomeHero } from '@/components/site/home/HomeHero'
import { LessonSection } from '@/components/site/home/LessonSection'
import { PricingSection } from '@/components/site/home/PricingSection'
import { ProgressSection } from '@/components/site/home/ProgressSection'
import { StartSection } from '@/components/site/home/StartSection'
import { pickTeacher, teacherPhotoUrl } from '@/components/site/home/pick'
import { TeacherSection } from '@/components/site/home/TeacherSection'
import { TestimonialsSection } from '@/components/site/home/TestimonialsSection'
import { filled } from '@/components/site/home/text'
import { WhatsAppSection } from '@/components/site/home/WhatsAppSection'
import { SiteShell } from '@/components/site/shell/SiteShell'
import {
  getCourses,
  getFaqs,
  getHome,
  getPackages,
  getSubjects,
  getTeachers,
  getTestimonials,
} from '@/data/content'
import { env } from '@/env'
import { hreflangLinks, localizedPath, type LocalizedPage } from '@/i18n/alternates'
import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales'

const page: LocalizedPage = { pathname: '/' }

async function pageLocale(): Promise<Locale> {
  const locale = await getLocale()
  return isLocale(locale) ? locale : DEFAULT_LOCALE
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await pageLocale()
  const t = await getTranslations('Home')
  const home = await getHome(locale)
  return {
    title: filled(home.seo?.title, t('metaTitle')),
    description: filled(home.seo?.description, t('metaDescription')),
    alternates: {
      canonical: localizedPath('/', locale),
      languages: hreflangLinks(page, env.NEXT_PUBLIC_SITE_URL),
    },
  }
}

/**
 * The home page (plan 11): what we teach, to whom, and how to start, in eleven sections. The
 * texts come from the `home` global with messages/{locale}.json as the original; the courses,
 * teacher, packages and questions from their collections. The closing section is the footer.
 */
export default async function HomePage() {
  const locale = await pageLocale()
  const [home, subjects, courses, teachers, packages, faqs, testimonials] = await Promise.all([
    getHome(locale),
    getSubjects(locale),
    getCourses(locale),
    getTeachers(locale),
    getPackages(locale),
    getFaqs(locale),
    getTestimonials(locale),
  ])
  const teacher = pickTeacher(home, teachers)

  return (
    <SiteShell page={page} tone="dark">
      <HomeHero home={home} locale={locale} />
      <StartSection home={home} subjects={subjects} />
      <LessonSection home={home} teacherPhoto={teacherPhotoUrl(teacher)} />
      <WhatsAppSection home={home} />
      <CoursesSection home={home} courses={courses} />
      <TeacherSection home={home} teacher={teacher} />
      <ProgressSection home={home} />
      <PricingSection home={home} packages={packages} locale={locale} />
      <TestimonialsSection home={home} testimonials={testimonials} />
      <FaqSection home={home} faqs={faqs} />
    </SiteShell>
  )
}
