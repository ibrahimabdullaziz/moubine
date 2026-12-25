// Runs before every `next build`.
//
// Next keeps its Data Cache (unstable_cache results) in .next/cache/fetch-cache
// and reuses it across builds. Content written outside the app — the seed
// scripts, migrations, or a build pointed at another database — never
// revalidates those tags, so a new build could serve stale data. The worst
// case is the noindex check: a cached `false` from before the seed would let
// search engines index placeholder content. Builds start from the database.
import { rmSync } from 'node:fs'

rmSync(new URL('../.next/cache/fetch-cache', import.meta.url), { recursive: true, force: true })
