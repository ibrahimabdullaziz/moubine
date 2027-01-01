// LCP and CLS of the public pages on a phone-sized Chromium with a slow 4G connection (plan 31).
//   node scripts/perf-vitals.mjs http://localhost:3000
// A lab measurement, not what real visitors see; it catches a page that got much slower.
import { chromium, devices } from '@playwright/test'

const LIMITS = { lcp: 2000, cls: 0.05 }
const PAGES = [
  '/',
  '/ar',
  '/cours',
  '/cours/coran/apprendre-a-lire-le-coran-depuis-zero',
  '/blog/comment-apprendre-a-lire-le-coran-quand-on-part-de-zero',
  '/tarifs',
]
const base = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')

const browser = await chromium.launch()
let failed = false
for (const path of PAGES) {
  const context = await browser.newContext({ ...devices['Pixel 5'] })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  // Slow 4G: 1.6 Mbit/s down, 150 ms round trip.
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  })
  await page.addInitScript(() => {
    window.__vitals = { lcp: 0, cls: 0 }
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__vitals.lcp = entry.startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__vitals.cls += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto(base + path, { waitUntil: 'load' })
  await page.waitForTimeout(1500)
  const { lcp, cls } = await page.evaluate(() => window.__vitals)
  const over = lcp > LIMITS.lcp || cls > LIMITS.cls
  failed ||= over
  console.log(`${over ? 'OVER' : 'ok  '} ${path}  LCP ${Math.round(lcp)}ms  CLS ${cls.toFixed(3)}`)
  await context.close()
}
await browser.close()
process.exit(failed ? 1 : 0)
