import { describe, expect, it } from 'vitest'

import { sitemapEntry } from './sitemap'

const site = 'https://moubine.test'

describe('sitemapEntry', () => {
  it('lists a static page in each language with all its alternates', () => {
    const entry = sitemapEntry({ pathname: '/pricing' }, 'fr', site)
    expect(entry?.url).toBe('https://moubine.test/tarifs')
    expect(entry?.alternates.languages).toEqual({
      fr: 'https://moubine.test/tarifs',
      ar: 'https://moubine.test/ar/pricing',
      en: 'https://moubine.test/en/pricing',
      'x-default': 'https://moubine.test/tarifs',
    })
  })

  it('leaves out a language the content is not published in', () => {
    const page = {
      pathname: '/blog/[slug]',
      slugs: { fr: 'lire', ar: 'lire-ar', en: 'read' },
      publishedLocales: ['fr', 'en'],
    } as const
    expect(sitemapEntry(page, 'ar', site)).toBeNull()
    const entry = sitemapEntry(page, 'en', site)
    expect(entry?.url).toBe('https://moubine.test/en/blog/read')
    expect(Object.keys(entry!.alternates.languages).sort()).toEqual(['en', 'fr', 'x-default'])
  })

  it('leaves out a language with no slug', () => {
    const page = { pathname: '/blog/[slug]', slugs: { fr: 'lire' } } as const
    expect(sitemapEntry(page, 'en', site)).toBeNull()
  })

  it('keeps a real date and drops an invalid one', () => {
    expect(
      sitemapEntry({ pathname: '/about' }, 'fr', site, '2027-01-10T08:00:00Z')?.lastModified,
    ).toEqual(new Date('2027-01-10T08:00:00Z'))
    expect(sitemapEntry({ pathname: '/about' }, 'fr', site, 'nope')).not.toHaveProperty(
      'lastModified',
    )
    expect(sitemapEntry({ pathname: '/about' }, 'fr', site)).not.toHaveProperty('lastModified')
  })
})
