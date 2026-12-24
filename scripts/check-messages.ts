/**
 * Fails when messages/{fr,ar,en}.json do not have exactly the same keys, or a value is empty.
 * French is the reference. Run in CI: `pnpm i18n:check`.
 */
import { readFileSync } from 'node:fs'

const LOCALES = ['fr', 'ar', 'en'] as const

function flatten(node: unknown, prefix = ''): Map<string, unknown> {
  if (node === null || typeof node !== 'object') return new Map([[prefix, node]])
  return new Map(
    Object.entries(node).flatMap(([key, value]) => [
      ...flatten(value, prefix ? `${prefix}.${key}` : key),
    ]),
  )
}

const catalogs = Object.fromEntries(
  LOCALES.map((locale) => [
    locale,
    flatten(JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8'))),
  ]),
) as Record<(typeof LOCALES)[number], Map<string, unknown>>

const problems: string[] = []
const reference = catalogs.fr

for (const locale of LOCALES) {
  const catalog = catalogs[locale]
  for (const key of reference.keys()) {
    if (!catalog.has(key)) problems.push(`${locale}.json: missing "${key}"`)
  }
  for (const [key, value] of catalog) {
    if (!reference.has(key)) problems.push(`${locale}.json: "${key}" is not in fr.json`)
    if (typeof value !== 'string' || value.trim() === '') {
      problems.push(`${locale}.json: "${key}" is empty or not text`)
    }
  }
}

if (problems.length > 0) {
  console.error(`Message files differ (${problems.length}):\n  ${problems.join('\n  ')}`)
  process.exit(1)
}
console.log(`Message files match: ${reference.size} keys in ${LOCALES.join(', ')}.`)
