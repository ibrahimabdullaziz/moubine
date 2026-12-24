import type { Locale } from '@/i18n/locales'

import data from './letters.json'

/**
 * The 28 letters of the alphabet in order, from docs/design/letters.json, until the `letters`
 * collection of plan 07 replaces this file. English falls back to French: the names are the
 * same transliteration, and the articulation text is not translated yet.
 */
export type Letter = {
  order: number
  letter: string
  name: string
  articulation: string
}

type RawLetter = (typeof data)[number]

export const LETTER_COUNT = 28

export function lettersFor(locale: Locale): Letter[] {
  const key = locale === 'ar' ? 'ar' : 'fr'
  return data.map((raw: RawLetter) => ({
    order: raw.order,
    letter: raw.letter,
    name: raw.name[key],
    articulation: raw.articulation[key],
  }))
}

/** Just the characters, for the progress arc. */
export const LETTERS: readonly string[] = data.map((raw) => raw.letter)
