/**
 * What a course page shows from the packages and the other courses (plan 12). Money stays in
 * integer cents; a package still marked as a placeholder has no price yet.
 */

type PricedPackage = {
  minutes: number
  lessonMinutes: number
  priceCents: number
  isPlaceholder?: boolean | null
  subjects?: (string | { id: string })[] | null
}

/** Lessons in a package: 480 minutes of 60-minute lessons is 8. */
export function lessonsIn(pack: Pick<PricedPackage, 'minutes' | 'lessonMinutes'>): number {
  return pack.lessonMinutes > 0 ? Math.round(pack.minutes / pack.lessonMinutes) : 0
}

/**
 * The lowest price of one lesson across the packages, in cents, rounded up so the page never
 * shows less than the visitor will pay, with the size of the package it comes from ("dans le
 * forfait de 12 séances"); null while no package has a real price.
 */
export function lowestLessonPrice(
  packages: PricedPackage[],
): { cents: number; lessons: number } | null {
  let best: { cents: number; lessons: number } | null = null
  for (const pack of packages) {
    const lessons = lessonsIn(pack)
    if (pack.isPlaceholder || pack.priceCents <= 0 || lessons <= 0) continue
    const cents = Math.ceil(pack.priceCents / lessons)
    if (!best || cents < best.cents) best = { cents, lessons }
  }
  return best
}

/** The packages usable for a subject: those listing it, and those listing no subject at all. */
export function packagesForSubject<P extends PricedPackage>(packages: P[], subjectId: string): P[] {
  return packages.filter(
    (pack) =>
      !pack.subjects?.length ||
      pack.subjects.some((ref) => (typeof ref === 'object' ? ref.id : ref) === subjectId),
  )
}

type RelatedCourse = { id: string; subject: string | { id: string } | null }

const subjectId = (course: RelatedCourse) =>
  typeof course.subject === 'object' ? course.subject?.id : course.subject

/**
 * "Et après ?": other courses of the same subject first, then the rest, each group in the
 * list's order (the admin's order), never the course itself.
 */
export function relatedCourses<C extends RelatedCourse>(course: C, courses: C[], limit = 3): C[] {
  const others = courses.filter((other) => other.id !== course.id)
  const same = others.filter((other) => subjectId(other) === subjectId(course))
  const rest = others.filter((other) => subjectId(other) !== subjectId(course))
  return [...same, ...rest].slice(0, limit)
}
