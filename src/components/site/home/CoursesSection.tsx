import { getTranslations } from 'next-intl/server'

import { CourseGrid } from '@/components/site/courses/CourseGrid'
import { courseHref } from '@/components/site/courses/links'
import type { Course, Home } from '@/payload-types'

import { pickCourses } from './pick'
import { filled } from './text'

/** Section 5, "Les cours": the title on one side, the course rows on the other. */
export async function CoursesSection({ home, courses }: { home: Home; courses: Course[] }) {
  const t = await getTranslations('Home.courses')
  const shown = pickCourses(home, courses).filter((course) => courseHref(course))
  if (!shown.length) return null

  return (
    <section className="mx-auto flex max-w-[1248px] flex-wrap gap-x-[88px] gap-y-10 px-page py-section">
      <div className="flex flex-[1_1_240px] flex-col gap-[18px]">
        <h2 className="font-display text-h2 leading-[1.16] font-normal ar:leading-[1.4]">
          {filled(home.courses?.title, t('title'))}
        </h2>
        <p className="max-w-[22em] text-muted">{filled(home.courses?.text, t('text'))}</p>
      </div>
      <CourseGrid courses={shown} className="min-w-0 flex-[2.6_1_320px]" />
    </section>
  )
}
