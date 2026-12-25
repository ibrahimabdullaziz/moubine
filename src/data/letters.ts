/**
 * The letters ring's shape, safe to import in client components. The names and articulation come
 * from the `letters` collection through `getRingLetters` in ./content.ts.
 */
export type Letter = {
  order: number
  letter: string
  name: string
  articulation: string
}

export const LETTER_COUNT = 28

/**
 * The 28 characters in order, for the progress arc. Fixed like the collection: editors correct
 * names, never the alphabet.
 */
export const LETTERS: readonly string[] = Array.from('ابتثجحخدذرزسشصضطظعغفقكلمنهوي')
