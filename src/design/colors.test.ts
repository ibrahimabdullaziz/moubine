import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { COLORS } from './colors'

const SRC = path.resolve(__dirname, '..')
const GLOBALS = path.join(SRC, 'app', '(site)', 'globals.css')

/** The files allowed to write a colour value: the tokens and their mirror for non-CSS places. */
const ALLOWED = new Set([
  GLOBALS,
  path.join(SRC, 'design', 'colors.ts'),
  // Temporary, until the client picks a green: see the file's comment.
  path.join(SRC, 'design', 'calmProposal.ts'),
])

// #abc, #aabbcc, #aabbccdd, rgb(), rgba(), hsl(), hsla().
const COLOR_VALUE = /#[0-9a-f]{3}(?:[0-9a-f]{3}(?:[0-9a-f]{2})?)?\b|\b(?:rgba?|hsla?)\(/i

function themeColors(): Record<string, string> {
  const css = readFileSync(GLOBALS, 'utf8')
  return Object.fromEntries(
    [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6});/gi)].map((match) => [
      match[1],
      match[2]?.toLowerCase(),
    ]),
  )
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) return entry.name === 'migrations' ? [] : sourceFiles(full)
    return /\.(tsx?|css|scss)$/.test(entry.name) && !entry.name.endsWith('.test.ts') ? [full] : []
  })
}

describe('colour tokens', () => {
  it('colors.ts matches the @theme values in globals.css', () => {
    const theme = themeColors()
    for (const [name, value] of Object.entries(COLORS)) {
      expect(theme[name], `--color-${name}`).toBe(value)
    }
  })

  it('no colour value is written outside the token files', () => {
    const offenders = sourceFiles(SRC)
      .filter((file) => !ALLOWED.has(file) && file !== path.join(SRC, 'payload-types.ts'))
      .filter((file) => COLOR_VALUE.test(readFileSync(file, 'utf8')))
      .map((file) => path.relative(SRC, file))
    expect(offenders).toEqual([])
  })
})
