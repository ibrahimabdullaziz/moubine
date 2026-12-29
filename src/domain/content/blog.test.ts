import { describe, expect, it } from 'vitest'

import {
  blogQuery,
  buildRss,
  escapeXml,
  headingIds,
  headingsOf,
  headingSlug,
  parseCategory,
  parsePage,
  revisedOn,
} from './blog'

describe('list address', () => {
  it('reads the category in the language of the page', () => {
    expect(parseCategory({ categorie: 'methode' }, 'fr')).toBeUndefined()
    expect(parseCategory({ categorie: 'method' }, 'fr')).toBe('method')
    expect(parseCategory({ category: 'kids' }, 'en')).toBe('kids')
    expect(parseCategory({ categorie: 'kids' }, 'ar')).toBeUndefined()
    expect(parseCategory({ category: ['quran', 'kids'] }, 'ar')).toBe('quran')
  })

  it('takes only a whole page number from 1', () => {
    expect(parsePage({ page: '3' })).toBe(3)
    for (const page of ['0', '-2', '1.5', 'abc', undefined]) expect(parsePage({ page })).toBe(1)
  })

  it('writes the query without the first page or an empty filter', () => {
    expect(blogQuery({}, 'fr')).toEqual({})
    expect(blogQuery({ page: 1 }, 'fr')).toEqual({})
    expect(blogQuery({ category: 'quran', page: 2 }, 'fr')).toEqual({
      categorie: 'quran',
      page: '2',
    })
    expect(blogQuery({ category: 'quran' }, 'en')).toEqual({ category: 'quran' })
  })
})

describe('table of contents', () => {
  const heading = (tag: string, text: string) => ({
    type: 'heading',
    tag,
    children: [{ type: 'text', text }],
  })
  const body = {
    root: {
      children: [
        { type: 'paragraph', children: [{ type: 'text', text: 'Intro' }] },
        heading('h2', 'Ce qui change la durée'),
        heading('h3', 'Le rythme'),
        heading('h4', 'Trop petit'),
        heading('h2', 'Ce qui change la durée'),
        heading('h2', 'ما الذي يغيّر المدة؟'),
      ],
    },
  }

  it('lists h2 and h3 in order and ignores the rest', () => {
    expect(headingsOf(body).map((h) => [h.level, h.text])).toEqual([
      [2, 'Ce qui change la durée'],
      [3, 'Le rythme'],
      [2, 'Ce qui change la durée'],
      [2, 'ما الذي يغيّر المدة؟'],
    ])
  })

  it('gives each heading a different address, Arabic ones too', () => {
    const ids = headingsOf(body).map((h) => h.id)
    expect(ids).toEqual([
      'ce-qui-change-la-duree',
      'le-rythme',
      'ce-qui-change-la-duree-2',
      'ما-الذي-يغير-المدة',
    ])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('is empty for an empty or missing body', () => {
    expect(headingsOf(null)).toEqual([])
    expect(headingsOf({ root: { children: [] } })).toEqual([])
  })

  it('never makes an empty id', () => {
    expect(headingSlug('???')).toBe('section')
    expect(headingIds(['???', '!!!'])).toEqual(['section', 'section-2'])
  })
})

describe('revisedOn', () => {
  it('shows only a date the author set, after the publication day', () => {
    expect(revisedOn('2027-01-10T00:00:00Z', null)).toBeNull()
    expect(revisedOn('2027-01-10T00:00:00Z', '2027-01-10T12:00:00Z')).toBeNull()
    expect(revisedOn('2027-01-10T00:00:00Z', '2027-01-09T00:00:00Z')).toBeNull()
    expect(revisedOn('2027-01-10T00:00:00Z', '2027-02-01T00:00:00Z')).toBe('2027-02-01T00:00:00Z')
    expect(revisedOn(null, '2027-02-01T00:00:00Z')).toBe('2027-02-01T00:00:00Z')
  })
})

describe('buildRss', () => {
  const feed = buildRss({
    title: 'Blog & co',
    description: 'd',
    url: 'https://x.test/blog',
    selfUrl: 'https://x.test/blog/rss.xml',
    language: 'fr',
    items: [
      {
        title: 'Lire <le> Coran',
        url: 'https://x.test/blog/a?x=1&y=2',
        summary: 'Réponse "courte"',
        publishedAt: '2027-01-10T00:00:00Z',
      },
      { title: 'Sans date', url: 'https://x.test/blog/b', summary: 's', publishedAt: null },
    ],
  })

  it('escapes what XML cannot hold', () => {
    expect(escapeXml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&apos;')
    expect(feed).toContain('<title>Blog &amp; co</title>')
    expect(feed).toContain('Lire &lt;le&gt; Coran')
    expect(feed).toContain('a?x=1&amp;y=2')
  })

  it('has the language, a date in RFC 822 form and skips a missing date', () => {
    expect(feed).toContain('<language>fr</language>')
    expect(feed).toContain('<pubDate>Sun, 10 Jan 2027 00:00:00 GMT</pubDate>')
    expect(feed.match(/<pubDate>/g)).toHaveLength(1)
    expect(feed.startsWith('<?xml version="1.0"')).toBe(true)
  })
})
