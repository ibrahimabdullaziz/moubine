import { getTranslations } from 'next-intl/server'

import { CourseCard } from '@/components/site/Cards'
import { cn } from '@/components/ui/cn'
import type { Course } from '@/payload-types'

import { courseForWhom, courseHref } from './links'

/** Courses as rows in columns (home "Les cours", the course list, a subject's page). */
export async function CourseGrid({
  courses,
  headingLevel = 3,
  className,
}: {
  courses: Course[]
  headingLevel?: 2 | 3
  className?: string
}) {
  const labels = await getTranslations('CourseLabels')
  return (
    <div
      className={cn(
        'grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-x-12',
        className,
      )}
    >
      {courses.flatMap((course) => {
        const href = courseHref(course)
        if (!href) return []
        return (
          <CourseCard
            key={course.id}
            href={href}
            title={course.title}
            audience={courseForWhom(course, labels)}
            headingLevel={headingLevel}
          />
        )
      })}
    </div>
  )
}
