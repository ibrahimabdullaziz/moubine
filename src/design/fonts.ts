import { El_Messiri, Readex_Pro } from 'next/font/google'

/**
 * The two site fonts, downloaded at build time and served from our own domain (no request to
 * Google from the visitor). They set CSS variables that `--font-display` and `--font-body` use
 * in globals.css. The lesson font is separate (lessonFont.ts) so only pages that need it load it.
 *
 * next/font reads its options at build time, so they are written out for each one.
 * Each family is two instances, Latin and Arabic, listed one after the other in the font stack.
 * Only the Latin files are preloaded: a French page never downloads the Arabic ones unless it
 * shows Arabic letters (the browser fetches a file only for characters it covers), which keeps
 * the preloaded fonts of a French page within the plan 31 budget.
 */
export const elMessiri = El_Messiri({
  weight: ['400', '500'],
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-el-messiri',
})
export const elMessiriArabic = El_Messiri({
  weight: ['400', '500'],
  display: 'swap',
  subsets: ['arabic'],
  preload: false,
  variable: '--font-el-messiri-arabic',
})

export const readexPro = Readex_Pro({
  weight: ['400', '500'],
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-readex-pro',
})
export const readexProArabic = Readex_Pro({
  weight: ['400', '500'],
  display: 'swap',
  subsets: ['arabic'],
  preload: false,
  variable: '--font-readex-pro-arabic',
})

export const siteFontVariables = [elMessiri, elMessiriArabic, readexPro, readexProArabic]
  .map((font) => font.variable)
  .join(' ')
