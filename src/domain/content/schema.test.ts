import { describe, expect, it } from 'vitest'

import {
  blogPosting,
  breadcrumbList,
  courseNode,
  jsonLdText,
  organizationGraph,
  profilePage,
} from './schema'

const site = 'https://example.test'

describe('jsonLdText', () => {
  it('escapes < so text cannot close the script tag', () => {
    const text = jsonLdText({ a: '</script><b>' })
    expect(text).not.toContain('<')
    expect(JSON.parse(text)).toEqual({ a: '</script><b>' })
  })
})

describe('organizationGraph', () => {
  const base = {
    siteUrl: site,
    locale: 'fr' as const,
    name: 'Moubine Institut',
    description: 'd',
    logoUrl: `${site}/logo.png`,
  }

  it('leaves out the phone while there is no number, and never rates itself', () => {
    const text = JSON.stringify(organizationGraph(base))
    expect(text).not.toContain('telephone')
    expect(text).not.toContain('sameAs')
    expect(text).not.toContain('AggregateRating')
  })

  it('carries the alternate names and the number once it is set', () => {
    const graph = organizationGraph({ ...base, whatsappNumber: '+33600000000' }) as {
      '@graph': Record<string, unknown>[]
    }
    const org = graph['@graph'][0]!
    expect(org.alternateName).toContain('مُبِين')
    expect(JSON.stringify(org)).toContain('+33600000000')
  })
})

describe('breadcrumbList', () => {
  it('numbers the items and leaves the current page without an address', () => {
    const list = breadcrumbList([{ name: 'Accueil', url: `${site}/` }, { name: 'Cours' }]) as {
      itemListElement: Record<string, unknown>[]
    }
    expect(list.itemListElement.map((item) => item.position)).toEqual([1, 2])
    expect(list.itemListElement[1]).not.toHaveProperty('item')
  })
})

describe('blogPosting', () => {
  it('uses the chosen dates and the reviewer, and drops missing parts', () => {
    const post = blogPosting({
      siteUrl: site,
      url: `${site}/blog/a`,
      locale: 'fr',
      title: 't',
      description: 'd',
      publishedAt: '2026-01-01',
      modifiedAt: '2026-02-01',
      author: { name: 'A' },
      reviewer: { name: 'R' },
    })
    expect(post.dateModified).toBe('2026-02-01')
    expect(post.reviewedBy).toEqual({ '@type': 'Person', name: 'R' })
    expect(post).not.toHaveProperty('image')
  })
})

describe('courseNode and profilePage', () => {
  it('link to the institute by id and carry no offer', () => {
    const course = courseNode({
      siteUrl: site,
      url: site,
      locale: 'ar',
      name: 'n',
      description: 'd',
    })
    expect(course.provider).toEqual({ '@id': `${site}/#organization` })
    expect(course).not.toHaveProperty('offers')
    const page = profilePage({ siteUrl: site, url: site, locale: 'fr', name: 'n', jobTitle: 'j' })
    expect(JSON.stringify(page)).toContain('worksFor')
  })
})
