// Page-weight budget for the public pages (plan 31). Run against a running production server:
//   node scripts/perf-budget.mjs http://localhost:3000
// Counts what a visitor downloads to show the first screen: the scripts in the HTML (gzipped, as
// served) and the fonts the page asks for first. Fails when a page is over budget.
import { gzipSync } from 'node:zlib'

// Plan 31 aims at 130KB of scripts and 120KB of fonts. Next's own runtime (react-dom and the
// client router) is already about 120KB gzipped, so these limits are the measured level plus a
// margin: they stop a page from getting heavier, and the lower goal stays open.
const BUDGET = { scriptKb: 200, fontKb: 135 }
const PAGES = [
  '/',
  '/ar',
  '/cours',
  '/cours/coran/apprendre-a-lire-le-coran-depuis-zero',
  '/blog/comment-apprendre-a-lire-le-coran-quand-on-part-de-zero',
  '/tarifs',
]

const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

async function bytes(url, gzip) {
  const response = await fetch(url, { headers: { 'accept-encoding': 'identity' } })
  const body = Buffer.from(await response.arrayBuffer())
  // Compressed size as a CDN would send it, whatever this server does itself.
  return gzip ? gzipSync(body, { level: 9 }).length : body.length
}

const seen = new Map()
async function sized(path, gzip) {
  const key = `${gzip}:${path}`
  if (!seen.has(key)) seen.set(key, await bytes(base + path, gzip))
  return seen.get(key)
}

let failed = false
for (const page of PAGES) {
  const html = await (await fetch(base + page)).text()
  // `noModule` scripts are for browsers too old to matter: a phone of today never downloads them.
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"[^>]*>/g)]
    .filter((m) => !/noModule/i.test(m[0]))
    .map((m) => m[1])
  // Fonts the HTML preloads are the ones the first screen needs.
  const fonts = [...html.matchAll(/<link[^>]+rel="preload"[^>]+as="font"[^>]*>/g)]
    .map((m) => /href="([^"]+)"/.exec(m[0])?.[1])
    .filter(Boolean)
  const scriptKb =
    (await Promise.all([...new Set(scripts)].map((s) => sized(s, true)))).reduce(
      (a, b) => a + b,
      0,
    ) / 1024
  const fontKb =
    (await Promise.all([...new Set(fonts)].map((f) => sized(f, false)))).reduce(
      (a, b) => a + b,
      0,
    ) / 1024
  const over = scriptKb > BUDGET.scriptKb || fontKb > BUDGET.fontKb
  failed ||= over
  console.log(
    `${over ? 'FAIL' : 'ok  '} ${page}  js ${scriptKb.toFixed(0)}KB/${BUDGET.scriptKb}  fonts ${fontKb.toFixed(0)}KB/${BUDGET.fontKb} (${scripts.length} scripts, ${fonts.length} fonts)`,
  )
}
process.exit(failed ? 1 : 0)
