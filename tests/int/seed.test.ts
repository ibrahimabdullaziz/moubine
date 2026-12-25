import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { countPlaceholders } from '@/data/placeholders'
import config from '@/payload.config'
import { clearPlaceholders, seed } from '@/seed/seed'

import { userData } from '../helpers/userData'

/**
 * `pnpm seed` and `pnpm seed:clear` on the real database. Most checks need a database without
 * starter content at the start (CI, a scratch database): on a database already seeded, clearing
 * would delete that content, and the counts depend on what was already replaced, so only the
 * "adds nothing the second time" check runs there.
 */

const run = Date.now()
let payload: Payload
/** The owner this file made on an empty database, removed at the end (see access.test.ts). */
let createdOwner: { id: string } | undefined
let fresh = false

const total = (counts: Record<string, number>) => Object.values(counts).reduce((a, b) => a + b, 0)

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    createdOwner = await payload.create({
      collection: 'users',
      data: userData({
        email: `seed-owner-${run}@example.com`,
        password: 'seed-password-123',
        name: 'Owner',
        role: 'owner',
      }),
    })
  }
  const demo = await payload.count({
    collection: 'users',
    where: { email: { like: 'demo-%@example.com' } },
  })
  fresh = total(await countPlaceholders(payload)) === 0 && demo.totalDocs === 0
})

afterAll(async () => {
  if (createdOwner) {
    await payload.db.deleteOne({ collection: 'users', where: { id: { equals: createdOwner.id } } })
  }
  await payload.destroy()
})

describe('seed', () => {
  // Several hundred writes: slow on a remote development database.
  it('adds nothing the second time', { timeout: 300_000 }, async () => {
    await seed(payload, { demoPassword: 'seed-demo-password' })
    const before = await countPlaceholders(payload)
    const again = await seed(payload, { demoPassword: 'seed-demo-password' })
    expect(again.created).toEqual({})
    expect(await countPlaceholders(payload)).toEqual(before)
    if (fresh) expect(before.courses).toBe(8)
  })

  it('publishes the starter content in the three languages', async (context) => {
    // On a database where the starter content was already replaced, there is nothing to check.
    if (!fresh) context.skip()
    const published = await countPlaceholders(payload, { published: true })
    expect(published.courses).toBeGreaterThanOrEqual(8)
    const { docs } = await payload.find({
      collection: 'courses',
      where: { isPlaceholder: { equals: true } },
      locale: 'ar',
      fallbackLocale: false,
      limit: 1,
    })
    expect(docs[0]?.title).toMatch(/[\u0600-\u06FF]/)
    expect(docs[0]?.publishedLocales).toEqual(['fr', 'ar', 'en'])
  })
})

describe('bulk edit', () => {
  // Payload saves the documents of a bulk edit in parallel with one shared request: a hook that
  // changed its language for a moment made every document but one fail (rich text "invalid").
  it('saves every document', async (context) => {
    if (!fresh) context.skip()
    const result = await payload.update({
      collection: 'posts',
      where: { isPlaceholder: { equals: true } },
      data: { isPlaceholder: true },
      locale: 'fr',
    })
    expect(result.errors).toEqual([])
    expect(result.docs.length).toBeGreaterThanOrEqual(3)
  })
})

describe('seed:clear', () => {
  it(
    'deletes the starter content and leaves real records and what they use',
    { timeout: 300_000 },
    async (context) => {
      // Known only once the database is read (see the comment at the top).
      if (!fresh) context.skip()
      const quran = (
        await payload.find({ collection: 'subjects', where: { slug: { equals: 'coran' } } })
      ).docs[0]!
      const arabic = (
        await payload.find({ collection: 'subjects', where: { slug: { equals: 'langue-arabe' } } })
      ).docs[0]!
      const realCourse = await payload.create({
        collection: 'courses',
        locale: 'fr',
        data: {
          title: `Cours réel ${run}`,
          subject: quran.id,
          audience: 'adults',
          level: 'beginner',
          format: 'individual',
          summary: 'Un vrai cours.',
          publishedLocales: ['fr'],
          _status: 'published',
        },
      })
      const realPackage = await payload.create({
        collection: 'packages',
        locale: 'fr',
        data: {
          name: `Forfait réel ${run}`,
          minutes: 240,
          lessonMinutes: 60,
          validityDays: 30,
          priceCents: 10000,
          currency: 'EUR',
          kind: 'individual',
          subjects: [arabic.id],
          publishedLocales: ['fr'],
        },
      })

      const report = await clearPlaceholders(payload)

      const left = await countPlaceholders(payload)
      expect({ ...left, subjects: 0 }).toEqual({
        'availability-rules': 0,
        posts: 0,
        courses: 0,
        faqs: 0,
        packages: 0,
        subjects: 0,
        teachers: 0,
      })
      // The two subjects real records use stay, and say why.
      expect(left.subjects).toBe(2)
      expect(report.kept.map((kept) => kept.id).sort()).toEqual([quran.id, arabic.id].sort())
      // The real records are untouched, links included.
      const course = await payload.findByID({ collection: 'courses', id: realCourse.id, depth: 0 })
      expect(course.subject).toBe(quran.id)
      const pack = await payload.findByID({ collection: 'packages', id: realPackage.id, depth: 0 })
      expect(pack.subjects).toEqual([arabic.id])
      // Demo accounts and their students are gone.
      const demo = await payload.count({
        collection: 'users',
        where: { email: { like: 'demo-%@example.com' } },
      })
      expect(demo.totalDocs).toBe(0)

      // Once the real records stop using them, the subjects go too.
      await payload.delete({ collection: 'courses', id: realCourse.id })
      await payload.delete({ collection: 'packages', id: realPackage.id })
      await clearPlaceholders(payload)
      expect(total(await countPlaceholders(payload))).toBe(0)
    },
  )
})
