import { describe, expect, it } from 'vitest'

import { lessonsIn, lowestLessonPrice, packagesForSubject, relatedCourses } from './coursePage'

const pack = (extra: Partial<Parameters<typeof lowestLessonPrice>[0][number]> = {}) => ({
  minutes: 480,
  lessonMinutes: 60,
  priceCents: 0,
  isPlaceholder: false,
  ...extra,
})

describe('lessonsIn', () => {
  it('counts the lessons of a package', () => {
    expect(lessonsIn({ minutes: 480, lessonMinutes: 60 })).toBe(8)
    expect(lessonsIn({ minutes: 180, lessonMinutes: 45 })).toBe(4)
    expect(lessonsIn({ minutes: 480, lessonMinutes: 0 })).toBe(0)
  })
})

describe('lowestLessonPrice', () => {
  it('is the cheapest lesson across the packages, in cents', () => {
    expect(
      lowestLessonPrice([
        pack({ minutes: 240, priceCents: 10000 }), // 4 lessons: 25.00
        pack({ minutes: 720, priceCents: 27000 }), // 12 lessons: 22.50
      ]),
    ).toEqual({ cents: 2250, lessons: 12 })
  })

  it('rounds up a price that does not divide evenly', () => {
    expect(lowestLessonPrice([pack({ minutes: 180, priceCents: 10000 })])).toEqual({
      cents: 3334,
      lessons: 3,
    })
  })

  it('is null while every package is a placeholder or free', () => {
    expect(lowestLessonPrice([])).toBeNull()
    expect(lowestLessonPrice([pack({ isPlaceholder: true, priceCents: 9000 }), pack()])).toBeNull()
  })
})

describe('packagesForSubject', () => {
  it('keeps the packages for this subject and those for every subject', () => {
    const packages = [
      { ...pack(), id: 'all', subjects: [] },
      { ...pack(), id: 'quran', subjects: ['s-quran'] },
      { ...pack(), id: 'arabic', subjects: [{ id: 's-arabic' }] },
      { ...pack(), id: 'none', subjects: null },
    ]
    expect(packagesForSubject(packages, 's-quran').map((p) => p.id)).toEqual([
      'all',
      'quran',
      'none',
    ])
  })
})

describe('relatedCourses', () => {
  const courses = [
    { id: 'q1', subject: 'quran' },
    { id: 'a1', subject: { id: 'arabic' } },
    { id: 'q2', subject: { id: 'quran' } },
    { id: 'q3', subject: 'quran' },
    { id: 'a2', subject: 'arabic' },
  ]

  it('puts the same subject first, never the course itself', () => {
    expect(relatedCourses(courses[0]!, courses).map((c) => c.id)).toEqual(['q2', 'q3', 'a1'])
    expect(relatedCourses(courses[1]!, courses).map((c) => c.id)).toEqual(['a2', 'q1', 'q2'])
  })

  it('returns fewer when there are few courses', () => {
    expect(relatedCourses(courses[0]!, courses.slice(0, 1))).toEqual([])
  })
})
