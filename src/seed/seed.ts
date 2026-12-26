import type { CollectionSlug, Payload, Where } from 'payload'

import { PLACEHOLDER_COLLECTIONS } from '@/data/placeholders'
import { slugify } from '@/domain/content/slug'
import { WHATSAPP_TEMPLATES } from '@/globals/WhatsAppTemplates'
import { LOCALES, type Locale } from '@/i18n/locales'

import {
  AVAILABILITY,
  COURSES,
  DEMO_ACCOUNTS,
  DEMO_STUDENTS,
  FAQS,
  PACKAGES,
  POST_EXCERPT,
  POST_SECTION_TEXT,
  POSTS,
  SUBJECTS,
  TEACHER,
  WHATSAPP_TEXTS,
  type Localized,
} from './content'
import { outline } from './lexical'
import { realReferences, tableOf } from './references'

/** Scripts run outside Next: nothing to revalidate. */
const context = { disableRevalidate: true }

type Data = Record<string, unknown>
type PerLocale = Record<Locale, Data>

export type SeedReport = { created: Record<string, number>; skipped: Record<string, number> }

function pick<K extends string>(fields: Record<K, Localized>, locale: Locale): Record<K, string> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, (value as Localized)[locale]]),
  ) as Record<K, string>
}

async function findOne(payload: Payload, collection: CollectionSlug, where: Where) {
  const { docs } = await payload.find({ collection, where, limit: 1, depth: 0, locale: 'fr' })
  return docs[0] as { id: string } | undefined
}

/**
 * Creates a record in French, then adds Arabic and English, then publishes the three languages:
 * every published language must be filled (`requireFilledLocales`), so it cannot be one call.
 */
async function createInAllLocales(
  payload: Payload,
  collection: CollectionSlug,
  shared: Data,
  localized: PerLocale,
  drafts = false,
): Promise<string> {
  const status = drafts ? { _status: 'published' } : {}
  const created = await payload.create({
    collection,
    locale: 'fr',
    data: { ...shared, ...localized.fr, ...status, publishedLocales: ['fr'] } as never,
    context,
  })
  await payload.update({
    collection,
    id: created.id,
    locale: 'ar',
    data: { ...localized.ar, ...status } as never,
    context,
  })
  await payload.update({
    collection,
    id: created.id,
    locale: 'en',
    data: { ...localized.en, ...status, publishedLocales: [...LOCALES] } as never,
    context,
  })
  return String(created.id)
}

const perLocale = (make: (locale: Locale) => Data): PerLocale =>
  Object.fromEntries(LOCALES.map((locale) => [locale, make(locale)])) as PerLocale

/**
 * Writes the starter content of plan 09. Safe to run again: a record already there (found by
 * its French slug, question or name) is left as it is, edits included.
 */
export async function seed(
  payload: Payload,
  { demoPassword, now = new Date() }: { demoPassword?: string; now?: Date } = {},
): Promise<SeedReport> {
  const report: SeedReport = { created: {}, skipped: {} }
  const count = (kind: 'created' | 'skipped', collection: string) => {
    report[kind][collection] = (report[kind][collection] ?? 0) + 1
  }

  const subjectIds = {} as Record<(typeof SUBJECTS)[number]['key'], string>
  for (const subject of SUBJECTS) {
    const existing = await findOne(payload, 'subjects', {
      slug: { equals: slugify(subject.name.fr) },
    })
    if (existing) {
      subjectIds[subject.key] = String(existing.id)
      count('skipped', 'subjects')
      continue
    }
    subjectIds[subject.key] = await createInAllLocales(
      payload,
      'subjects',
      { icon: subject.icon, order: subject.order, archWord: subject.archWord, isPlaceholder: true },
      perLocale((l) =>
        pick(
          { name: subject.name, description: subject.description, cardLink: subject.cardLink },
          l,
        ),
      ),
    )
    count('created', 'subjects')
  }

  for (const [index, course] of COURSES.entries()) {
    if (await findOne(payload, 'courses', { slug: { equals: slugify(course.title.fr) } })) {
      count('skipped', 'courses')
      continue
    }
    await createInAllLocales(
      payload,
      'courses',
      {
        subject: subjectIds[course.subject],
        audience: course.audience,
        level: course.level,
        format: 'individual',
        durationMinutes: 60,
        archText: course.archText,
        order: index + 1,
        isPlaceholder: true,
      },
      perLocale((l) => ({
        ...pick({ title: course.title, summary: course.summary, forWhom: course.forWhom }, l),
        outcomes: course.outcomes.map((outcome) => ({ text: outcome[l] })),
        syllabus: course.syllabus?.map((stage) => ({
          glyph: stage.glyph,
          title: stage.title[l],
          description: stage.description[l],
        })),
      })),
      true,
    )
    count('created', 'courses')
  }

  let teacherId = (await findOne(payload, 'teachers', { isPlaceholder: { equals: true } }))?.id
  if (teacherId) {
    count('skipped', 'teachers')
  } else {
    teacherId = await createInAllLocales(
      payload,
      'teachers',
      {
        name: TEACHER.name,
        // Required by the schema; the client gives the real one with the profile.
        gender: 'male',
        languages: ['fr', 'ar'],
        subjects: Object.values(subjectIds),
        timezone: 'Europe/Paris',
        active: true,
        isPlaceholder: true,
      },
      perLocale((l) => ({ headline: TEACHER.headline[l] })),
    )
    count('created', 'teachers')
  }

  for (const pack of PACKAGES) {
    // By size, not name: renaming a starter package must not make the seed create it again.
    const where: Where = {
      and: [{ minutes: { equals: pack.lessons * 60 } }, { isPlaceholder: { equals: true } }],
    }
    if (await findOne(payload, 'packages', where)) {
      count('skipped', 'packages')
      continue
    }
    await createInAllLocales(
      payload,
      'packages',
      {
        minutes: pack.lessons * 60,
        lessonMinutes: 60,
        validityDays: pack.validityDays,
        priceCents: 0,
        currency: 'EUR',
        kind: 'individual',
        subjects: Object.values(subjectIds),
        active: true,
        highlighted: pack.highlighted,
        order: pack.order,
        isPlaceholder: true,
      },
      perLocale((l) => pick({ name: pack.name, tagline: pack.tagline }, l)),
    )
    count('created', 'packages')
  }

  for (const [index, faq] of FAQS.entries()) {
    if (await findOne(payload, 'faqs', { question: { equals: faq.question.fr } })) {
      count('skipped', 'faqs')
      continue
    }
    await createInAllLocales(
      payload,
      'faqs',
      { topic: faq.topic, order: index + 1, isPlaceholder: true },
      perLocale((l) => pick({ question: faq.question, answer: faq.answer }, l)),
    )
    count('created', 'faqs')
  }

  for (const post of POSTS) {
    if (await findOne(payload, 'posts', { slug: { equals: slugify(post.title.fr) } })) {
      count('skipped', 'posts')
      continue
    }
    await createInAllLocales(
      payload,
      'posts',
      {
        category: post.category,
        author: teacherId,
        publishedAt: now.toISOString(),
        isPlaceholder: true,
      },
      perLocale((l) => ({
        title: post.title[l],
        excerpt: POST_EXCERPT[l],
        body: outline(
          post.sections.map((section) => ({ heading: section[l], text: POST_SECTION_TEXT[l] })),
          l === 'ar' ? 'rtl' : 'ltr',
        ),
      })),
      true,
    )
    count('created', 'posts')
  }

  const rules = await payload.count({
    collection: 'availability-rules',
    where: { and: [{ teacher: { equals: teacherId } }, { isPlaceholder: { equals: true } }] },
  })
  if (rules.totalDocs > 0) {
    count('skipped', 'availability-rules')
  } else {
    for (const rule of AVAILABILITY) {
      await payload.create({
        collection: 'availability-rules',
        data: { ...rule, teacher: teacherId, isPlaceholder: true },
        context,
      })
      count('created', 'availability-rules')
    }
  }

  // Templates: only the empty ones, so a text edited in the panel is never replaced.
  for (const locale of LOCALES) {
    const current = (await payload.findGlobal({
      slug: 'whatsapp-templates',
      locale,
      fallbackLocale: false,
    })) as unknown as Record<string, unknown>
    const missing = WHATSAPP_TEMPLATES.filter((name) => !current[name])
    if (missing.length === 0) {
      count('skipped', 'whatsapp-templates')
      continue
    }
    await payload.updateGlobal({
      slug: 'whatsapp-templates',
      locale,
      data: Object.fromEntries(missing.map((name) => [name, WHATSAPP_TEXTS[name][locale]])),
      context,
    })
    count('created', 'whatsapp-templates')
  }

  if (demoPassword) await seedDemoAccounts(payload, demoPassword, String(teacherId), count)
  return report
}

async function seedDemoAccounts(
  payload: Payload,
  password: string,
  teacherId: string,
  count: (kind: 'created' | 'skipped', collection: string) => void,
) {
  // The first account of an empty database becomes the owner: never let a demo account be it.
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    payload.logger.warn('Seed: no owner yet, demo accounts skipped. Create the owner in /admin.')
    return
  }
  for (const account of DEMO_ACCOUNTS) {
    let user = await findOne(payload, 'users', { email: { equals: account.email } })
    if (user) {
      count('skipped', 'users')
    } else {
      user = await payload.create({
        collection: 'users',
        data: {
          ...account,
          password,
          status: 'active',
          preferredLanguage: 'fr',
          timezone: 'Europe/Paris',
          _verified: true,
        },
        context,
      })
      count('created', 'users')
    }
    if (account.role === 'teacher') {
      const teacher = await payload.findByID({ collection: 'teachers', id: teacherId, depth: 0 })
      if (!teacher.user) {
        await payload.update({
          collection: 'teachers',
          id: teacherId,
          data: { user: user.id },
          context,
        })
      }
    }
    if (account.role === 'customer') {
      const students = await payload.count({
        collection: 'students',
        where: { account: { equals: user.id } },
      })
      if (students.totalDocs === 0) {
        for (const student of DEMO_STUDENTS) {
          await payload.create({
            collection: 'students',
            data: { ...student, account: user.id },
            context,
          })
          count('created', 'students')
        }
      }
    }
  }
}

export type ClearReport = {
  deleted: Record<string, number>
  kept: { collection: string; id: string; reason: string }[]
}

/**
 * Deletes the starter content: records marked `isPlaceholder`, then the demo accounts and their
 * students. A placeholder that a real record points at stays (deleting it would change the real
 * record) and is listed in `kept`, like any record the collection refuses to delete.
 */
export async function clearPlaceholders(payload: Payload): Promise<ClearReport> {
  const report: ClearReport = { deleted: {}, kept: [] }
  const remove = async (collection: CollectionSlug, id: string) => {
    const references = await realReferences(payload, { table: tableOf(collection), id })
    if (references.length > 0) {
      report.kept.push({ collection, id, reason: `used by ${references.join(', ')}` })
      return
    }
    try {
      await payload.delete({ collection, id, context })
      report.deleted[collection] = (report.deleted[collection] ?? 0) + 1
    } catch (error) {
      report.kept.push({ collection, id, reason: (error as Error).message })
    }
  }

  for (const collection of PLACEHOLDER_COLLECTIONS) {
    const { docs } = await payload.find({
      collection,
      where: { isPlaceholder: { equals: true } },
      pagination: false,
      depth: 0,
    })
    for (const doc of docs) await remove(collection, String(doc.id))
  }

  const { docs: demoUsers } = await payload.find({
    collection: 'users',
    where: { email: { in: DEMO_ACCOUNTS.map((account) => account.email) } },
    pagination: false,
    depth: 0,
  })
  for (const user of demoUsers) {
    const { docs: students } = await payload.find({
      collection: 'students',
      where: { account: { equals: user.id } },
      pagination: false,
      depth: 0,
    })
    for (const student of students) await remove('students', String(student.id))
    await remove('users', String(user.id))
  }
  return report
}
