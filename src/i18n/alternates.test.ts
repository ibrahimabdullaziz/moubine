import { describe, expect, it } from 'vitest'

import { isPublishedIn } from '../fields/publishedLocales'
import {
  availableLocales,
  hreflangLinks,
  localizedPath,
  publicPathFromSegments,
  parentPathname,
  switcherLinks,
} from './alternates'

const SITE = 'https://moubine.example'

const quran = {
  pathname: '/courses/[subject]' as const,
  slugs: { fr: 'coran', ar: 'quran', en: 'quran' },
  publishedLocales: ['fr', 'ar', 'en'],
}

describe('localizedPath', () => {
  it('follows the URL table of plan 03', () => {
    expect(localizedPath('/courses', 'fr')).toBe('/cours')
    expect(localizedPath('/courses', 'ar')).toBe('/ar/courses')
    expect(localizedPath('/pricing', 'fr')).toBe('/tarifs')
    expect(localizedPath('/pricing', 'en')).toBe('/en/pricing')
    expect(localizedPath('/book', 'fr')).toBe('/reserver')
    expect(localizedPath('/account', 'fr')).toBe('/compte')
    expect(localizedPath('/blog', 'ar')).toBe('/ar/blog')
  })

  it('puts French at the root and prefixes the other languages', () => {
    expect(localizedPath('/', 'fr')).toBe('/')
    expect(localizedPath('/', 'ar')).toBe('/ar')
    expect(localizedPath('/', 'en')).toBe('/en')
  })

  it('fills the slug of each language', () => {
    expect(localizedPath('/courses/[subject]', 'fr', 'coran')).toBe('/cours/coran')
    expect(localizedPath('/courses/[subject]', 'ar', 'quran')).toBe('/ar/courses/quran')
  })

  it('fills several segments by name', () => {
    const slugs = { subject: 'coran', slug: 'tajwid-debutants' }
    expect(localizedPath('/courses/[subject]/[slug]', 'fr', slugs)).toBe(
      '/cours/coran/tajwid-debutants',
    )
    expect(() => localizedPath('/courses/[subject]/[slug]', 'fr', { subject: 'coran' })).toThrow(
      /\[slug\]/,
    )
  })

  it('refuses a dynamic path without a slug', () => {
    expect(() => localizedPath('/courses/[subject]', 'fr')).toThrow(/needs a slug for \[subject\]/)
  })
})

describe('parentPathname', () => {
  it('goes up to the closest static page', () => {
    expect(parentPathname('/courses/[subject]')).toBe('/courses')
    expect(parentPathname('/blog/[slug]')).toBe('/blog')
    expect(parentPathname('/pricing')).toBe('/')
    expect(parentPathname('/')).toBe('/')
  })
})

describe('a course in three languages', () => {
  it('opens at three different URLs and the switcher moves between them', () => {
    expect(switcherLinks(quran)).toEqual({
      fr: '/cours/coran',
      ar: '/ar/courses/quran',
      en: '/en/courses/quran',
    })
  })

  it('lists every language in hreflang with x-default on French', () => {
    expect(hreflangLinks(quran, SITE)).toEqual({
      fr: `${SITE}/cours/coran`,
      ar: `${SITE}/ar/courses/quran`,
      en: `${SITE}/en/courses/quran`,
      'x-default': `${SITE}/cours/coran`,
    })
  })
})

describe('a course published in French only', () => {
  const frenchOnly = { ...quran, publishedLocales: ['fr'] }

  it('does not exist in Arabic or English', () => {
    expect(availableLocales(frenchOnly)).toEqual(['fr'])
    expect(isPublishedIn(frenchOnly, 'ar')).toBe(false)
    expect(isPublishedIn(frenchOnly, 'fr')).toBe(true)
  })

  it('sends the switcher to the course list in the other languages', () => {
    expect(switcherLinks(frenchOnly)).toEqual({
      fr: '/cours/coran',
      ar: '/ar/courses',
      en: '/en/courses',
    })
  })

  it('keeps hreflang to French alone', () => {
    expect(hreflangLinks(frenchOnly, SITE)).toEqual({
      fr: `${SITE}/cours/coran`,
      'x-default': `${SITE}/cours/coran`,
    })
  })
})

describe('edge cases', () => {
  it('treats a published language without a slug as missing', () => {
    const noArabicSlug = { ...quran, slugs: { fr: 'coran', en: 'quran' } }
    expect(availableLocales(noArabicSlug)).toEqual(['fr', 'en'])
  })

  it('puts x-default on the first language when French is missing', () => {
    const arabicOnly = { ...quran, publishedLocales: ['ar'] }
    expect(hreflangLinks(arabicOnly, SITE)['x-default']).toBe(`${SITE}/ar/courses/quran`)
  })

  it('treats a document without the field as unpublished', () => {
    expect(isPublishedIn({}, 'fr')).toBe(false)
    expect(isPublishedIn({ publishedLocales: null }, 'fr')).toBe(false)
  })

  it('gives static pages every language', () => {
    expect(switcherLinks({ pathname: '/' })).toEqual({ fr: '/', ar: '/ar', en: '/en' })
  })
})

describe('publicPathFromSegments', () => {
  it('turns internal segments back into the address the visitor typed', () => {
    expect(publicPathFromSegments('fr', ['courses', 'coran', 'tajwid'])).toBe('/cours/coran/tajwid')
    expect(publicPathFromSegments('ar', ['courses', 'quran', 'tajwid'])).toBe(
      '/ar/courses/quran/tajwid',
    )
    expect(publicPathFromSegments('fr', ['teachers', 'amina'])).toBe('/enseignants/amina')
    expect(publicPathFromSegments('fr', ['pricing'])).toBe('/tarifs')
  })

  it('reads one unknown segment as a page slug', () => {
    expect(publicPathFromSegments('fr', ['mentions-legales'])).toBe('/mentions-legales')
    expect(publicPathFromSegments('en', ['legal'])).toBe('/en/legal')
  })

  it('keeps a path matching no route as typed', () => {
    expect(publicPathFromSegments('fr', ['a', 'b', 'c', 'd'])).toBe('/a/b/c/d')
    expect(publicPathFromSegments('ar', ['a', 'b', 'c', 'd'])).toBe('/ar/a/b/c/d')
  })
})

describe('a course page with two segments', () => {
  const tajwid = {
    pathname: '/courses/[subject]/[slug]' as const,
    slugs: {
      fr: { subject: 'coran', slug: 'le-tajwid' },
      en: { subject: 'quran', slug: 'tajweed' },
    },
    publishedLocales: ['fr', 'ar', 'en'],
  }

  it('builds hreflang from both segments, only where both exist', () => {
    expect(hreflangLinks(tajwid, SITE)).toEqual({
      fr: `${SITE}/cours/coran/le-tajwid`,
      en: `${SITE}/en/courses/quran/tajweed`,
      'x-default': `${SITE}/cours/coran/le-tajwid`,
    })
  })

  it('sends the switcher to the course list where the course is missing', () => {
    expect(switcherLinks(tajwid).ar).toBe('/ar/courses')
  })
})
