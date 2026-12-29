import { POST_CATEGORIES } from '@/collections/options'
import type { Locale } from '@/i18n/locales'

/**
 * Blog rules without a database: the list's address (category and page in the URL), the table of
 * contents of an article, the update date shown, and the RSS feed. Pure functions, tested alone.
 */
export type PostCategory = (typeof POST_CATEGORIES)[number]

type SearchParams = Record<string, string | string[] | undefined>

const CATEGORY_KEY = { fr: 'categorie', other: 'category' } as const

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** The category filter (`?categorie=methode` is French, `?category=method` the other languages). */
export function parseCategory(params: SearchParams, locale: Locale): PostCategory | undefined {
  const value = first(params[locale === 'fr' ? CATEGORY_KEY.fr : CATEGORY_KEY.other])
  return POST_CATEGORIES.find((category) => category === value)
}

/** A page number from `?page=`: a whole number from 1, else the first page. */
export function parsePage(params: SearchParams): number {
  const value = Number(first(params.page))
  return Number.isInteger(value) && value >= 1 ? value : 1
}

/** The query for a list address; the first page and "all" leave no trace. */
export function blogQuery(
  { category, page }: { category?: PostCategory; page?: number },
  locale: Locale,
): Record<string, string> {
  const query: Record<string, string> = {}
  if (category) query[locale === 'fr' ? CATEGORY_KEY.fr : CATEGORY_KEY.other] = category
  if (page && page > 1) query.page = String(page)
  return query
}

export type Heading = { id: string; text: string; level: 2 | 3 }

type Node = { type?: string; tag?: string; text?: string; children?: Node[] }

function textOf(node: Node): string {
  if (typeof node.text === 'string') return node.text
  return (node.children ?? []).map(textOf).join('')
}

/** A heading's address: lower case, letters and digits of any alphabet, dashes between words. */
export function headingSlug(text: string): string {
  return (
    text
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

/**
 * An id for each heading in order, adding `-2`, `-3` to a repeated one. The article's table of
 * contents and the headings it links to both come from this, so they always match.
 */
export function headingIds(texts: readonly string[]): string[] {
  const seen = new Map<string, number>()
  return texts.map((text) => {
    const base = headingSlug(text)
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return count === 1 ? base : `${base}-${count}`
  })
}

/** The h2 and h3 of an article's body (a Lexical state), in order, for its table of contents. */
export function headingsOf(body: unknown): Heading[] {
  const root = (body as { root?: Node } | null | undefined)?.root
  const found: { text: string; level: 2 | 3 }[] = []
  for (const node of root?.children ?? []) {
    if (node.type !== 'heading' || (node.tag !== 'h2' && node.tag !== 'h3')) continue
    const text = textOf(node).trim()
    if (text) found.push({ text, level: node.tag === 'h2' ? 2 : 3 })
  }
  const ids = headingIds(found.map((heading) => heading.text))
  return found.map((heading, index) => ({ ...heading, id: ids[index]! }))
}

/**
 * The date an article was last revised, when to show it: only a date the author chose, and only
 * when it is after the publication day. A save never moves it (plan 16).
 */
export function revisedOn(
  publishedAt: string | null | undefined,
  contentUpdatedAt: string | null | undefined,
): string | null {
  if (!contentUpdatedAt) return null
  if (publishedAt && contentUpdatedAt.slice(0, 10) <= publishedAt.slice(0, 10)) return null
  return contentUpdatedAt
}

const XML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => XML_ESCAPES[char]!)
}

export type FeedItem = { title: string; url: string; summary: string; publishedAt: string | null }

/** An RSS 2.0 feed for one language: the newest articles with their short answer. */
export function buildRss(feed: {
  title: string
  description: string
  url: string
  selfUrl: string
  language: Locale
  items: readonly FeedItem[]
}): string {
  const items = feed.items
    .map((item) => {
      const date = item.publishedAt ? new Date(item.publishedAt) : null
      return [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(item.url)}</guid>`,
        date && !Number.isNaN(date.getTime())
          ? `      <pubDate>${date.toUTCString()}</pubDate>`
          : '',
        `      <description>${escapeXml(item.summary)}</description>`,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(feed.title)}</title>`,
    `    <link>${escapeXml(feed.url)}</link>`,
    `    <description>${escapeXml(feed.description)}</description>`,
    `    <language>${feed.language}</language>`,
    `    <atom:link href="${escapeXml(feed.selfUrl)}" rel="self" type="application/rss+xml" />`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
}
