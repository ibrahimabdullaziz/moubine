/**
 * URL slugs: lowercase Latin letters, digits and single hyphens, in every language. Arabic URLs
 * stay Latin so they copy and share cleanly (see src/i18n/routing.ts).
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export const SLUG_MAX_LENGTH = 80

export function isSlug(value: string): boolean {
  return value.length <= SLUG_MAX_LENGTH && SLUG_PATTERN.test(value)
}

/**
 * Turns a title into a slug: accents dropped (é → e), ligatures spelled out (œ → oe), anything
 * else outside a-z and 0-9 becomes a hyphen. An Arabic title gives an empty string: the caller
 * then falls back to another language's slug or asks the editor to type one.
 */
export function slugify(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug.slice(0, SLUG_MAX_LENGTH).replace(/-+$/, '')
}
