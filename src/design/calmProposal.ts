/**
 * TEMPORARY: a calmer green proposed to the client, shown on /design next to the current one.
 * Same hues, about a third less saturated, a touch lighter; every text pair keeps a contrast of
 * 4.5 or more (lowest: muted-on-dark on green-light, 4.79). Once the client picks, copy the chosen
 * values into globals.css and colors.ts, and delete this file and the switch on /design.
 */
export const CALM_GREENS = {
  green: '#2a4b46',
  'green-light': '#395b55',
  'green-deep': '#203c37',
  'line-on-dark': '#486a63',
  'outline-on-dark': '#7b948d',
  'muted-on-dark': '#c7d1cd',
  field: '#7f8f8a',
  'letter-off': '#859d97',
} as const

/** CSS that swaps the green tokens inside `[data-palette="calm"]`. */
export const calmPaletteCss = `[data-palette="calm"]{${Object.entries(CALM_GREENS)
  .map(([name, value]) => `--color-${name}:${value};`)
  .join('')}}`
