import type { Locale } from '@/i18n/locales'

/** A JSON-LD node: plain JSON, already built from what the page shows. */
export type JsonLdNode = Record<string, unknown>

const CONTEXT = 'https://schema.org'

/** Other spellings of the name, for the organization's `alternateName`. */
export const BRAND_ALTERNATE_NAMES = ['Moubine', 'مبين', 'مُبِين', 'Moubin'] as const

/**
 * JSON for a `<script type="application/ld+json">`. `<` is escaped so text from the panel
 * can never close the tag, and the two line separators that break older parsers are escaped too.
 */
export function jsonLdText(data: JsonLdNode): string {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029')
}

/** Stable ids, the same on every page, so the nodes of different pages join into one entity. */
export const organizationId = (siteUrl: string) => `${siteUrl}/#organization`
export const websiteId = (siteUrl: string) => `${siteUrl}/#website`

/** Drops what is empty, so the output never carries a blank value the page does not show. */
function clean<T extends JsonLdNode>(node: T): T {
  return Object.fromEntries(
    Object.entries(node).filter(([, value]) => {
      if (value == null || value === '') return false
      return !(Array.isArray(value) && value.length === 0)
    }),
  ) as T
}

/**
 * The institute and its site, on every page. `telephone` is the WhatsApp number the site shows;
 * it is left out while the number is empty. No rating of any kind.
 */
export function organizationGraph(input: {
  siteUrl: string
  locale: Locale
  name: string
  description: string
  logoUrl: string
  whatsappNumber?: string | null
  sameAs?: readonly string[]
}): JsonLdNode {
  const { siteUrl, locale } = input
  return {
    '@context': CONTEXT,
    '@graph': [
      clean({
        '@type': 'EducationalOrganization',
        '@id': organizationId(siteUrl),
        name: input.name,
        alternateName: [...BRAND_ALTERNATE_NAMES],
        description: input.description,
        url: `${siteUrl}/`,
        logo: input.logoUrl,
        sameAs: input.sameAs ? [...input.sameAs] : [],
        contactPoint: input.whatsappNumber
          ? {
              '@type': 'ContactPoint',
              contactType: 'customer service',
              telephone: input.whatsappNumber,
              availableLanguage: ['fr', 'ar', 'en'],
            }
          : undefined,
      }),
      {
        '@type': 'WebSite',
        '@id': websiteId(siteUrl),
        url: `${siteUrl}/`,
        name: input.name,
        inLanguage: locale,
        publisher: { '@id': organizationId(siteUrl) },
      },
    ],
  }
}

export type BreadcrumbItem = { name: string; url?: string }

/** "Accueil / Cours / Coran": the last item is the page itself and carries no address. */
export function breadcrumbList(items: readonly BreadcrumbItem[]): JsonLdNode {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) =>
      clean({ '@type': 'ListItem', position: index + 1, name: item.name, item: item.url }),
    ),
  }
}

export type PersonRef = { name: string; url?: string }

/** An article with its author, its reviewer and the dates the page shows. */
export function blogPosting(input: {
  siteUrl: string
  url: string
  locale: Locale
  title: string
  description: string
  imageUrl?: string | null
  publishedAt?: string | null
  modifiedAt?: string | null
  author?: PersonRef | null
  reviewer?: PersonRef | null
}): JsonLdNode {
  const person = (ref: PersonRef) => clean({ '@type': 'Person', name: ref.name, url: ref.url })
  return clean({
    '@context': CONTEXT,
    '@type': 'BlogPosting',
    mainEntityOfPage: input.url,
    url: input.url,
    headline: input.title,
    description: input.description,
    image: input.imageUrl,
    inLanguage: input.locale,
    datePublished: input.publishedAt,
    dateModified: input.modifiedAt ?? input.publishedAt,
    author: input.author ? person(input.author) : undefined,
    reviewedBy: input.reviewer ? person(input.reviewer) : undefined,
    publisher: { '@id': organizationId(input.siteUrl) },
  })
}

/**
 * A course. No `offers`: a price is only ever shown as a starting figure that the client has not
 * confirmed yet, and a value in the data that the visitor cannot see is not allowed.
 */
export function courseNode(input: {
  siteUrl: string
  url: string
  locale: Locale
  name: string
  description: string
}): JsonLdNode {
  return clean({
    '@context': CONTEXT,
    '@type': 'Course',
    url: input.url,
    name: input.name,
    description: input.description,
    inLanguage: input.locale,
    provider: { '@id': organizationId(input.siteUrl) },
  })
}

/** A list of pages, in the order the page shows them. */
export function itemList(items: readonly { name: string; url: string }[]): JsonLdNode {
  return {
    '@context': CONTEXT,
    '@type': 'ItemList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  }
}

/** A teacher's own page: the person and the line the page shows under their name. */
export function profilePage(input: {
  siteUrl: string
  url: string
  locale: Locale
  name: string
  jobTitle: string
  imageUrl?: string | null
}): JsonLdNode {
  return {
    '@context': CONTEXT,
    '@type': 'ProfilePage',
    url: input.url,
    inLanguage: input.locale,
    mainEntity: clean({
      '@type': 'Person',
      name: input.name,
      jobTitle: input.jobTitle,
      image: input.imageUrl,
      worksFor: { '@id': organizationId(input.siteUrl) },
    }),
  }
}
