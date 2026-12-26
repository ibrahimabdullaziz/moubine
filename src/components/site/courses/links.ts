import type { getTranslations } from 'next-intl/server'

import type { Course } from '@/payload-types'

type CourseLabels = Awaited<ReturnType<typeof getTranslations<'CourseLabels'>>>

/** The course page's link, or null while the course or its subject has no slug in this language. */
export function courseHref(course: Pick<Course, 'slug' | 'subject'>) {
  const subject = typeof course.subject === 'object' ? course.subject?.slug : null
  if (!course.slug || !subject) return null
  return {
    pathname: '/courses/[subject]/[slug]' as const,
    params: { subject, slug: course.slug },
  }
}

/** "Adultes, grands débutants": the panel's line, else made from the audience and the level. */
export function courseForWhom(
  course: Pick<Course, 'forWhom' | 'audience' | 'level'>,
  labels: CourseLabels,
): string {
  if (course.forWhom?.trim()) return course.forWhom
  return labels('forWhom', {
    audience: labels(`audience.${course.audience}`),
    level: labels(`level.${course.level}`),
  })
}
