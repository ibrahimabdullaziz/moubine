import { describe, expect, it } from 'vitest'

import type { Course, Faq, Home, Package, Teacher } from '@/payload-types'

import {
  HOME_COURSES,
  HOME_FAQS,
  packagePrice,
  pickCourses,
  pickFaqs,
  pickTeacher,
  teacherPhotoUrl,
} from './pick'

const home = (data: Partial<Home> = {}) => ({ id: 'home', ...data }) as Home
const course = (id: string) => ({ id, title: id }) as Course
const faq = (id: string) => ({ id, question: id }) as Faq
const teacher = (id: string, extra: Partial<Teacher> = {}) =>
  ({ id, name: id, ...extra }) as Teacher
const pack = (extra: Partial<Package>) =>
  ({ id: 'p', name: 'p', priceCents: 0, isPlaceholder: false, ...extra }) as Package

describe('pickCourses', () => {
  const published = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(course)

  it('shows the first six by order when nothing is picked', () => {
    expect(pickCourses(home(), published).map((c) => c.id)).toEqual(['a', 'b', 'c', 'd', 'e', 'f'])
    expect(HOME_COURSES).toBe(6)
  })

  it('keeps the panel order, as ids or as documents', () => {
    const picked = home({ courses: { courses: ['g', course('b'), 'a'] } })
    expect(pickCourses(picked, published).map((c) => c.id)).toEqual(['g', 'b', 'a'])
  })

  it('skips a picked course that is not published in this language', () => {
    const picked = home({ courses: { courses: ['gone', 'c'] } })
    expect(pickCourses(picked, published).map((c) => c.id)).toEqual(['c'])
  })

  it('falls back to the published list when every pick is unpublished', () => {
    const picked = home({ courses: { courses: ['gone'] } })
    expect(pickCourses(picked, published)).toHaveLength(6)
  })

  it('returns nothing when no course is published', () => {
    expect(pickCourses(home({ courses: { courses: ['a'] } }), [])).toEqual([])
  })
})

describe('pickFaqs', () => {
  const published = ['1', '2', '3', '4', '5', '6', '7'].map(faq)

  it('shows the first five by order when nothing is picked', () => {
    expect(pickFaqs(home(), published).map((f) => f.id)).toEqual(['1', '2', '3', '4', '5'])
    expect(HOME_FAQS).toBe(5)
  })

  it('keeps the panel order and drops unpublished ones', () => {
    const picked = home({ faq: { faqs: ['7', 'gone', faq('2')] } })
    expect(pickFaqs(picked, published).map((f) => f.id)).toEqual(['7', '2'])
  })
})

describe('pickTeacher', () => {
  const active = [teacher('t1'), teacher('t2')]

  it('uses the teacher picked in the panel', () => {
    expect(pickTeacher(home({ teacher: { teacher: 't2' } }), active)?.id).toBe('t2')
    expect(pickTeacher(home({ teacher: { teacher: teacher('t2') } }), active)?.id).toBe('t2')
  })

  it('falls back to the first active teacher when the pick is not active', () => {
    expect(pickTeacher(home({ teacher: { teacher: 'gone' } }), active)?.id).toBe('t1')
    expect(pickTeacher(home(), active)?.id).toBe('t1')
  })

  it('returns null with no active teacher', () => {
    expect(pickTeacher(home({ teacher: { teacher: 't1' } }), [])).toBeNull()
  })
})

describe('teacherPhotoUrl', () => {
  it('reads the url of a populated photo only', () => {
    expect(teacherPhotoUrl(null)).toBeNull()
    expect(teacherPhotoUrl(teacher('t', { photo: 'media-id' }))).toBeNull()
    expect(
      teacherPhotoUrl(
        teacher('t', { photo: { id: 'm', url: '/media/t.jpg' } as Teacher['photo'] }),
      ),
    ).toBe('/media/t.jpg')
  })
})

describe('packagePrice', () => {
  it('hides the price of a starter package until the client sets it', () => {
    expect(packagePrice(pack({ isPlaceholder: true, priceCents: 0 }))).toBeNull()
    expect(packagePrice(pack({ isPlaceholder: true, priceCents: 4000 }))).toBeNull()
    expect(packagePrice(pack({ priceCents: 0 }))).toBeNull()
  })

  it('returns the price in cents once set', () => {
    expect(packagePrice(pack({ priceCents: 4000 }))).toBe(4000)
  })
})
