/**
 * The brand colours for places that cannot read CSS variables: the web app manifest, the browser
 * theme colour, generated images and the hex codes printed on /design. Same values as the `@theme` block in
 * src/app/(site)/globals.css; src/design/colors.test.ts fails if the two drift apart.
 * In components, use the Tailwind classes (`bg-green`) or `var(--color-green)` instead.
 */
export const COLORS = {
  green: '#1f4d45',
  'green-light': '#2c5e55',
  paper: '#f7f4ec',
  mint: '#e3ebe6',
  'gold-pale': '#f6eada',
  gold: '#edcb98',
  'gold-dark': '#7f5a2c',
} as const

export type ColorName = keyof typeof COLORS
