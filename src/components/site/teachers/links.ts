import type { Teacher } from '@/payload-types'

/** A teacher's page, or null while the teacher has no address (not saved with a name yet). */
export function teacherHref(teacher: Pick<Teacher, 'slug'>) {
  if (!teacher.slug) return null
  return { pathname: '/teachers/[slug]' as const, params: { slug: teacher.slug } }
}
