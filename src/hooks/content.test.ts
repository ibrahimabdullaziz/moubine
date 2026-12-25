import type { FlattenedField } from 'payload'
import { describe, expect, it } from 'vitest'

import { isSitePath } from '@/collections/Redirects'
import { canPublishTestimonial } from '@/collections/Testimonials'

import { missingForLocales } from './publishable'
import { onlyLocalizedChanged } from './revalidate'
import { isLive } from './slugRedirects'

describe('missingForLocales', () => {
  const stored = { title: { fr: 'Tajwid', ar: '', en: 'Tajweed' }, slug: { fr: 'tajwid' } }

  it('lists the empty required fields of each published language', () => {
    expect(
      missingForLocales({
        locales: ['fr', 'ar', 'en'],
        fields: ['title', 'slug'],
        current: {},
        currentLocale: 'fr',
        stored,
      }),
    ).toEqual([
      { locale: 'ar', field: 'title' },
      { locale: 'ar', field: 'slug' },
      { locale: 'en', field: 'slug' },
    ])
  })

  it('takes the values being saved for the language being edited', () => {
    expect(
      missingForLocales({
        locales: ['ar'],
        fields: ['title', 'slug'],
        current: { title: 'التجويد', slug: 'tajwid' },
        currentLocale: 'ar',
        stored,
      }),
    ).toEqual([])
    // Clearing the French title while publishing French is refused.
    expect(
      missingForLocales({
        locales: ['fr'],
        fields: ['title'],
        current: { title: '  ' },
        currentLocale: 'fr',
        stored,
      }),
    ).toEqual([{ locale: 'fr', field: 'title' }])
  })

  it('reads a shared (not localized) field the same in every language', () => {
    expect(
      missingForLocales({
        locales: ['fr', 'ar'],
        fields: ['name'],
        current: {},
        currentLocale: 'fr',
        stored: { name: 'Amina' },
      }),
    ).toEqual([])
  })
})

describe('onlyLocalizedChanged', () => {
  const fields = [
    { name: 'title', type: 'text', localized: true },
    { name: 'priceCents', type: 'number' },
    { name: 'cover', type: 'upload' },
    { name: 'updatedAt', type: 'date' },
    {
      name: 'seo',
      type: 'group',
      flattenedFields: [
        { name: 'title', type: 'text', localized: true },
        { name: 'noindex', type: 'checkbox' },
      ],
    },
  ] as unknown as FlattenedField[]

  it('is true when only translated text changed', () => {
    expect(
      onlyLocalizedChanged(
        fields,
        { title: 'B', priceCents: 1, updatedAt: '2', seo: { title: 'B', noindex: false } },
        { title: 'A', priceCents: 1, updatedAt: '1', seo: { title: 'A', noindex: false } },
      ),
    ).toBe(true)
  })

  it('is false when a shared field changed, inside a group too', () => {
    expect(onlyLocalizedChanged(fields, { priceCents: 2 }, { priceCents: 1 })).toBe(false)
    expect(
      onlyLocalizedChanged(fields, { seo: { noindex: true } }, { seo: { noindex: false } }),
    ).toBe(false)
  })

  it('compares relations by id, whatever the depth', () => {
    expect(onlyLocalizedChanged(fields, { cover: { id: 'x', url: '/a' } }, { cover: 'x' })).toBe(
      true,
    )
  })

  it('is false on create', () => {
    expect(onlyLocalizedChanged(fields, { title: 'A' }, undefined)).toBe(false)
  })
})

describe('isLive', () => {
  it('needs a slug, the published status (with drafts) and the language', () => {
    const doc = { slug: 'tajwid', _status: 'published', publishedLocales: ['fr'] }
    expect(isLive(doc, 'fr')).toBe(true)
    expect(isLive(doc, 'ar')).toBe(false)
    expect(isLive({ ...doc, _status: 'draft' }, 'fr')).toBe(false)
    expect(isLive({ ...doc, slug: '' }, 'fr')).toBe(false)
    // No drafts on the collection: no status at all.
    expect(isLive({ slug: 'amina', publishedLocales: ['fr'] }, 'fr')).toBe(true)
  })
})

describe('isSitePath', () => {
  it('accepts site paths only', () => {
    for (const ok of ['/', '/cours/coran', '/ar/courses/quran/tajwid'])
      expect(isSitePath(ok)).toBe(true)
    for (const bad of ['cours', '//evil.example', 'https://x.fr/a', '/a b', '/a?x=1', '/a/'])
      expect(isSitePath(bad)).toBe(false)
  })
})

describe('canPublishTestimonial', () => {
  it('needs consent to publish in any language', () => {
    expect(canPublishTestimonial({ publishedLocales: [], consentConfirmed: false })).toBe(true)
    expect(canPublishTestimonial({ publishedLocales: ['fr'], consentConfirmed: false })).toBe(false)
    expect(canPublishTestimonial({ publishedLocales: ['fr'], consentConfirmed: true })).toBe(true)
  })
})
