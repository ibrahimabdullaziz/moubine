import { El_Messiri, Readex_Pro } from 'next/font/google'

/**
 * The two site fonts, downloaded at build time and served from our own domain (no request to
 * Google from the visitor). They set CSS variables that `--font-display` and `--font-body` use
 * in globals.css. The lesson font is separate (lessonFont.ts) so only pages that need it load it.
 */
export const elMessiri = El_Messiri({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-el-messiri',
})

export const readexPro = Readex_Pro({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500'],
  display: 'swap',
  variable: '--font-readex-pro',
})

export const siteFontVariables = `${elMessiri.variable} ${readexPro.variable}`
