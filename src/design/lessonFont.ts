import { Scheherazade_New } from 'next/font/google'

/**
 * Font for lesson material with full vowel marks. Kept out of fonts.ts so the file only ships with
 * pages that render `LessonText`. Not for long Quran text: that needs a licensed mushaf font.
 */
export const scheherazadeNew = Scheherazade_New({
  subsets: ['arabic'],
  weight: ['400'],
  display: 'swap',
  variable: '--font-scheherazade-new',
})
