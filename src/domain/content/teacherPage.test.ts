import { describe, expect, it } from 'vitest'

import {
  gendersOf,
  genderQuery,
  hasSingleTeacher,
  parseGenderFilter,
  shownQualifications,
} from './teacherPage'

describe('shownQualifications', () => {
  const complete = { title: 'Ijaza', institution: 'Université', year: 2015, verified: true }

  it('keeps a verified, complete qualification', () => {
    expect(shownQualifications([complete])).toEqual([
      { title: 'Ijaza', institution: 'Université', year: 2015 },
    ])
  })

  it('never shows one that was not verified', () => {
    expect(shownQualifications([{ ...complete, verified: false }])).toEqual([])
    expect(shownQualifications([{ ...complete, verified: undefined }])).toEqual([])
  })

  it('skips one missing its name, institution or year in this language', () => {
    expect(
      shownQualifications([
        { ...complete, title: ' ' },
        { ...complete, institution: null },
        { ...complete, year: null },
        complete,
      ]),
    ).toHaveLength(1)
  })

  it('accepts no list at all', () => {
    expect(shownQualifications(undefined)).toEqual([])
    expect(shownQualifications(null)).toEqual([])
  })
})

describe('gender filter', () => {
  it('reads French words on the French site and English ones elsewhere', () => {
    expect(parseGenderFilter({ genre: 'femme' }, 'fr')).toBe('female')
    expect(parseGenderFilter({ gender: 'male' }, 'ar')).toBe('male')
    expect(parseGenderFilter({ gender: 'male' }, 'en')).toBe('male')
  })

  it('ignores another language’s key and words, and unknown values', () => {
    expect(parseGenderFilter({ gender: 'female' }, 'fr')).toBeUndefined()
    expect(parseGenderFilter({ genre: 'femme' }, 'en')).toBeUndefined()
    expect(parseGenderFilter({ genre: 'martien' }, 'fr')).toBeUndefined()
    expect(parseGenderFilter({}, 'fr')).toBeUndefined()
  })

  it('takes the first of a repeated key', () => {
    expect(parseGenderFilter({ genre: ['homme', 'femme'] }, 'fr')).toBe('male')
  })

  it('writes the query the same way it reads it', () => {
    expect(genderQuery('female', 'fr')).toEqual({ genre: 'femme' })
    expect(genderQuery('male', 'ar')).toEqual({ gender: 'male' })
    expect(genderQuery(undefined, 'fr')).toEqual({})
  })
})

describe('the teachers present', () => {
  it('lists the genders found, in the usual order', () => {
    expect(gendersOf([{ gender: 'female' }, { gender: 'male' }])).toEqual(['male', 'female'])
    expect(gendersOf([{ gender: 'female' }])).toEqual(['female'])
    expect(gendersOf([])).toEqual([])
  })

  it('knows when there is only one teacher', () => {
    expect(hasSingleTeacher([1])).toBe(true)
    expect(hasSingleTeacher([])).toBe(false)
    expect(hasSingleTeacher([1, 2])).toBe(false)
  })
})
