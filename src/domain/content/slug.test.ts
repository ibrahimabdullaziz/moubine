import { describe, expect, it } from 'vitest'

import { isSlug, SLUG_MAX_LENGTH, slugify } from './slug'

describe('slugify', () => {
  it('drops French accents and apostrophes', () => {
    expect(slugify('Lecture du Coran pour débutants')).toBe('lecture-du-coran-pour-debutants')
    expect(slugify('L’arabe de A à Z')).toBe('larabe-de-a-a-z')
    expect(slugify("Cours d'arabe")).toBe('cours-darabe')
  })

  it('spells out ligatures', () => {
    expect(slugify('Cœur et œuvre')).toBe('coeur-et-oeuvre')
  })

  it('keeps digits and collapses separators', () => {
    expect(slugify('  Niveau 2 — Tajwid !  ')).toBe('niveau-2-tajwid')
  })

  it('gives nothing for an Arabic title', () => {
    expect(slugify('تعليم القرآن للأطفال')).toBe('')
  })

  it('stays within the maximum length without a trailing hyphen', () => {
    const slug = slugify('mot '.repeat(40))
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX_LENGTH)
    expect(isSlug(slug)).toBe(true)
  })
})

describe('isSlug', () => {
  it('accepts what slugify makes', () => {
    expect(isSlug('coran-enfants')).toBe(true)
    expect(isSlug('niveau-2')).toBe(true)
  })

  it('refuses capitals, spaces, accents, Arabic and stray hyphens', () => {
    for (const bad of [
      'Coran',
      'coran enfants',
      'débutant',
      'قرآن',
      '-coran',
      'coran-',
      'a--b',
      '',
    ])
      expect(isSlug(bad)).toBe(false)
  })
})
