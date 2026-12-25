import type { Course, Faq, Home, Media, Package, Teacher } from '@/payload-types'

export const HOME_COURSES = 6
export const HOME_FAQS = 5

type Ref<T extends { id: string }> = string | T

const idOf = <T extends { id: string }>(ref: Ref<T>) => (typeof ref === 'object' ? ref.id : ref)

/**
 * The documents picked in the admin panel, in that order, keeping only those in `docs` (the
 * published list of this language); with none left, the first ones of `docs`.
 */
function pickInOrder<T extends { id: string }>(
  chosen: Ref<T>[] | null | undefined,
  docs: T[],
  limit: number,
): T[] {
  const byId = new Map(docs.map((doc) => [doc.id, doc]))
  const picked = (chosen ?? []).flatMap((ref) => byId.get(idOf(ref)) ?? [])
  return (picked.length ? picked : docs).slice(0, limit)
}

/** Section 5: the courses picked in the panel, or the first six by order. */
export function pickCourses(home: Home, courses: Course[]): Course[] {
  return pickInOrder(home.courses?.courses, courses, HOME_COURSES)
}

/** Section 10: the questions picked in the panel, or the first five by order. */
export function pickFaqs(home: Home, faqs: Faq[]): Faq[] {
  return pickInOrder(home.faq?.faqs, faqs, HOME_FAQS)
}

/** The teacher picked in the admin panel if active and published here, else the first one. */
export function pickTeacher(home: Home, teachers: Teacher[]): Teacher | null {
  const ref = home.teacher?.teacher
  const id = ref ? idOf(ref) : null
  return teachers.find((teacher) => teacher.id === id) ?? teachers[0] ?? null
}

export function teacherPhotoUrl(teacher: Teacher | null): string | null {
  const photo = teacher?.photo
  return photo && typeof photo === 'object' ? ((photo as Media).url ?? null) : null
}

/**
 * A package's price, or null while the client has not set it: starter packages (plan 09) are
 * marked as placeholders with a price of 0, and show the bracketed "[PRIX] €" instead.
 */
export function packagePrice(pack: Package): number | null {
  return pack.isPlaceholder || pack.priceCents <= 0 ? null : pack.priceCents
}
