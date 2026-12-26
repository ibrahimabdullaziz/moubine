import { AUDIENCES, LEVELS } from '@/collections/options'
import type { Locale } from '@/i18n/locales'

/**
 * The course list's filters (plan 12), kept in the URL so they work without JavaScript and can be
 * shared: `/cours?niveau=debutant`. Keys and values are French on the French site, English on the
 * Arabic and English ones (Latin letters copy and share cleanly, like the paths). An unknown key
 * or value is ignored: the list is never empty because of a typo in a link.
 */
export type Audience = (typeof AUDIENCES)[number]
export type Level = (typeof LEVELS)[number]

export type CourseFilter = {
  /** The subject's slug in this language. */
  subject?: string
  audience?: Audience
  level?: Level
}

export type FilterKey = keyof CourseFilter

const KEYS: Record<'fr' | 'other', Record<FilterKey, string>> = {
  fr: { subject: 'sujet', audience: 'public', level: 'niveau' },
  other: { subject: 'subject', audience: 'audience', level: 'level' },
}

const FRENCH_AUDIENCE: Record<Audience, string> = {
  kids: 'enfants',
  teens: 'ados',
  adults: 'adultes',
  women: 'femmes',
}

const FRENCH_LEVEL: Record<Level, string> = {
  beginner: 'debutant',
  intermediate: 'intermediaire',
  advanced: 'avance',
}

const keysFor = (locale: Locale) => KEYS[locale === 'fr' ? 'fr' : 'other']

function word<T extends string>(value: T, french: Record<T, string>, locale: Locale): string {
  return locale === 'fr' ? french[value] : value
}

function fromWord<T extends string>(
  text: string | undefined,
  values: readonly T[],
  french: Record<T, string>,
  locale: Locale,
): T | undefined {
  return values.find((value) => word(value, french, locale) === text)
}

type SearchParams = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/** Reads the filters from the URL; `subjects` are the slugs published in this language. */
export function parseCourseFilter(
  params: SearchParams,
  locale: Locale,
  subjects: readonly string[],
): CourseFilter {
  const keys = keysFor(locale)
  const filter: CourseFilter = {}
  const subject = first(params[keys.subject])
  if (subject && subjects.includes(subject)) filter.subject = subject
  const audience = fromWord(first(params[keys.audience]), AUDIENCES, FRENCH_AUDIENCE, locale)
  if (audience) filter.audience = audience
  const level = fromWord(first(params[keys.level]), LEVELS, FRENCH_LEVEL, locale)
  if (level) filter.level = level
  return filter
}

/** The query string for a set of filters, always in the same order, for links. */
export function courseFilterQuery(filter: CourseFilter, locale: Locale): Record<string, string> {
  const keys = keysFor(locale)
  const query: Record<string, string> = {}
  if (filter.subject) query[keys.subject] = filter.subject
  if (filter.audience) query[keys.audience] = word(filter.audience, FRENCH_AUDIENCE, locale)
  if (filter.level) query[keys.level] = word(filter.level, FRENCH_LEVEL, locale)
  return query
}

/** The filters with one of them set to `value`, or removed when `value` is undefined. */
export function withFilter<K extends FilterKey>(
  filter: CourseFilter,
  key: K,
  value: CourseFilter[K] | undefined,
): CourseFilter {
  const next = { ...filter }
  if (value === undefined) delete next[key]
  else next[key] = value
  return next
}

export const isFiltered = (filter: CourseFilter) => Object.keys(filter).length > 0

type FilterableCourse = {
  audience: string
  level: string
  subject: string | { slug?: string | null } | null
}

/** The courses matching every filter. Courses arrive with their subject populated. */
export function filterCourses<C extends FilterableCourse>(courses: C[], filter: CourseFilter): C[] {
  return courses.filter(
    (course) =>
      (!filter.subject ||
        (typeof course.subject === 'object' && course.subject?.slug === filter.subject)) &&
      (!filter.audience || course.audience === filter.audience) &&
      (!filter.level || course.level === filter.level),
  )
}
