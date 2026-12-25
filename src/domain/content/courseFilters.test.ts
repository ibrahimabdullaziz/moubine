import { describe, expect, it } from 'vitest'

import {
  courseFilterQuery,
  filterCourses,
  isFiltered,
  parseCourseFilter,
  withFilter,
} from './courseFilters'

const SUBJECTS = ['coran', 'langue-arabe']

describe('parseCourseFilter', () => {
  it('reads French keys and values on the French site', () => {
    expect(
      parseCourseFilter({ sujet: 'coran', public: 'adultes', niveau: 'debutant' }, 'fr', SUBJECTS),
    ).toEqual({ subject: 'coran', audience: 'adults', level: 'beginner' })
  })

  it('reads English keys and values on the Arabic and English sites', () => {
    for (const locale of ['ar', 'en'] as const) {
      expect(
        parseCourseFilter({ subject: 'quran', audience: 'kids', level: 'advanced' }, locale, [
          'quran',
        ]),
      ).toEqual({ subject: 'quran', audience: 'kids', level: 'advanced' })
    }
  })

  it('ignores unknown keys, values and subjects', () => {
    expect(parseCourseFilter({ niveau: 'expert', sujet: 'piano', x: '1' }, 'fr', SUBJECTS)).toEqual(
      {},
    )
    // The other language's words do not count.
    expect(parseCourseFilter({ level: 'beginner' }, 'fr', SUBJECTS)).toEqual({})
    expect(parseCourseFilter({ level: 'debutant' }, 'en', SUBJECTS)).toEqual({})
  })

  it('takes the first value of a repeated key', () => {
    expect(parseCourseFilter({ niveau: ['avance', 'debutant'] }, 'fr', SUBJECTS)).toEqual({
      level: 'advanced',
    })
  })
})

describe('courseFilterQuery', () => {
  it('writes back what parseCourseFilter reads, in every language', () => {
    const filter = { subject: 'coran', audience: 'teens', level: 'intermediate' } as const
    for (const locale of ['fr', 'ar', 'en'] as const) {
      const query = courseFilterQuery(filter, locale)
      expect(parseCourseFilter(query, locale, ['coran'])).toEqual(filter)
    }
    expect(courseFilterQuery(filter, 'fr')).toEqual({
      sujet: 'coran',
      public: 'ados',
      niveau: 'intermediaire',
    })
  })

  it('is empty without filters', () => {
    expect(courseFilterQuery({}, 'fr')).toEqual({})
    expect(isFiltered({})).toBe(false)
  })
})

describe('withFilter', () => {
  it('sets and removes one filter, leaving the others', () => {
    const filter = { subject: 'coran', level: 'beginner' } as const
    expect(withFilter(filter, 'level', 'advanced')).toEqual({ subject: 'coran', level: 'advanced' })
    expect(withFilter(filter, 'subject', undefined)).toEqual({ level: 'beginner' })
    expect(isFiltered(withFilter({}, 'audience', 'kids'))).toBe(true)
  })
})

describe('filterCourses', () => {
  const courses = [
    { id: 'a', audience: 'adults', level: 'beginner', subject: { slug: 'coran' } },
    { id: 'b', audience: 'kids', level: 'beginner', subject: { slug: 'langue-arabe' } },
    { id: 'c', audience: 'adults', level: 'advanced', subject: { slug: 'coran' } },
  ]
  const ids = (filter: Parameters<typeof filterCourses>[1]) =>
    filterCourses(courses, filter).map((course) => course.id)

  it('keeps the courses matching every filter, in order', () => {
    expect(ids({})).toEqual(['a', 'b', 'c'])
    expect(ids({ subject: 'coran' })).toEqual(['a', 'c'])
    expect(ids({ level: 'beginner' })).toEqual(['a', 'b'])
    expect(ids({ subject: 'coran', level: 'beginner', audience: 'adults' })).toEqual(['a'])
    expect(ids({ audience: 'women' })).toEqual([])
  })
})
