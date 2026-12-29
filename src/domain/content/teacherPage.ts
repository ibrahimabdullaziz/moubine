import { GENDERS } from '@/collections/options'
import type { Locale } from '@/i18n/locales'

/**
 * What the public may know about a teacher (plan 13): a qualification shows only once the staff
 * ticked "verified" after seeing the proof, and the teacher list filters by gender once there are
 * both. Pure functions, so the rules are tested without a database.
 */
export type Gender = (typeof GENDERS)[number]

export type QualificationLike = {
  title?: string | null
  institution?: string | null
  year?: number | null
  verified?: boolean | null
}

export type ShownQualification = { title: string; institution: string; year: number }

/**
 * The qualifications to show: verified, and complete in this language (a name, an institution and
 * a year). One missing a part is skipped rather than shown half-written, and an unverified one
 * never shows, whatever else is filled.
 */
export function shownQualifications(
  list: readonly QualificationLike[] | null | undefined,
): ShownQualification[] {
  return (list ?? []).flatMap((item) => {
    const title = item.title?.trim()
    const institution = item.institution?.trim()
    if (!item.verified || !title || !institution || !item.year) return []
    return [{ title, institution, year: item.year }]
  })
}

const FILTER_KEY = { fr: 'genre', other: 'gender' } as const
const FRENCH_GENDER: Record<Gender, string> = { male: 'homme', female: 'femme' }

type SearchParams = Record<string, string | string[] | undefined>

const keyFor = (locale: Locale) => FILTER_KEY[locale === 'fr' ? 'fr' : 'other']
const wordFor = (gender: Gender, locale: Locale) =>
  locale === 'fr' ? FRENCH_GENDER[gender] : gender

/** `?genre=femme` on the French site, `?gender=female` on the others; anything else is ignored. */
export function parseGenderFilter(params: SearchParams, locale: Locale): Gender | undefined {
  const raw = params[keyFor(locale)]
  const value = Array.isArray(raw) ? raw[0] : raw
  return GENDERS.find((gender) => wordFor(gender, locale) === value)
}

export function genderQuery(gender: Gender | undefined, locale: Locale): Record<string, string> {
  return gender ? { [keyFor(locale)]: wordFor(gender, locale) } : {}
}

/** The genders among the teachers, in the usual order. The filter shows only with two of them. */
export function gendersOf(teachers: readonly { gender: Gender }[]): Gender[] {
  return GENDERS.filter((gender) => teachers.some((teacher) => teacher.gender === gender))
}

/** The page of one teacher is the list's only choice while there is a single active teacher. */
export const hasSingleTeacher = (teachers: readonly unknown[]) => teachers.length === 1

/** "Ijaza en tajwid, Université Al-Azhar, 2015": one line, for places with no room for a list. */
export const qualificationLine = (item: ShownQualification) =>
  `${item.title}, ${item.institution}, ${item.year}`
