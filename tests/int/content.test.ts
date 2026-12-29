import { getPayload, type CollectionSlug, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import {
  findArchivedCourse,
  findCourseSlugs,
  listCourses,
  listLetters,
  listPosts,
  listTestimonials,
} from '@/data/queries'
import { outline } from '@/seed/lexical'
import { onlyLocalizedChanged } from '@/hooks/revalidate'
import config from '@/payload.config'
import type { Course, Subject, User } from '@/payload-types'

import { userData } from '../helpers/userData'

const run = Date.now()
const tag = (name: string) => `${name}-${run}`

let payload: Payload
let staff: User
const created: { collection: CollectionSlug; id: string }[] = []

async function subject(slugBase: string, extra: Partial<Subject> = {}) {
  const doc = await payload.create({
    collection: 'subjects',
    locale: 'fr',
    data: { name: `Matière ${slugBase}`, publishedLocales: ['fr'], ...extra },
  })
  created.push({ collection: 'subjects', id: doc.id })
  return doc
}

async function course(subjectId: string, title: string, extra: Partial<Course> = {}) {
  const doc = await payload.create({
    collection: 'courses',
    locale: 'fr',
    data: {
      title,
      subject: subjectId,
      audience: 'adults',
      level: 'beginner',
      format: 'individual',
      summary: 'Pour les adultes qui débutent.',
      publishedLocales: ['fr'],
      _status: 'published',
      ...extra,
    },
  })
  created.push({ collection: 'courses', id: doc.id })
  return doc
}

async function redirectFrom(from: string) {
  const { docs } = await payload.find({
    collection: 'redirects',
    where: { from: { equals: from } },
  })
  return docs[0]?.to ?? null
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } } })
  if (owners.totalDocs === 0) {
    const owner = await payload.create({
      collection: 'users',
      data: userData({
        email: `content-owner-${run}@example.com`,
        password: 'content-password-123',
        name: 'Owner',
        role: 'owner',
      }),
    })
    created.push({ collection: 'users', id: owner.id })
  }
  staff = await payload.create({
    collection: 'users',
    data: userData({
      email: `content-staff-${run}@example.com`,
      password: 'content-password-123',
      name: 'Staff',
      role: 'staff',
    }),
  })
})

afterAll(async () => {
  for (const { collection, id } of created.reverse()) {
    await payload.db.deleteOne({ collection, where: { id: { equals: id } } }).catch(() => {})
  }
  await payload.db.deleteMany({
    collection: 'redirects',
    where: { from: { contains: String(run) } },
  })
  await payload.db.deleteOne({ collection: 'users', where: { id: { equals: staff.id } } })
  await payload.destroy()
})

describe('slugs', () => {
  it('are made from the title and tidied when typed', async () => {
    const doc = await subject(tag('auto'))
    expect(doc.slug).toBe(`matiere-auto-${run}`)
    const typed = await payload.update({
      collection: 'subjects',
      id: doc.id,
      locale: 'fr',
      data: { slug: `Mon Slug ${run}` },
    })
    expect(typed.slug).toBe(`mon-slug-${run}`)
  })

  it('fall back to the French slug for an Arabic title', async () => {
    const doc = await subject(tag('arabic'))
    const ar = await payload.update({
      collection: 'subjects',
      id: doc.id,
      locale: 'ar',
      data: { name: 'تعليم القرآن' },
    })
    expect(ar.slug).toBe(doc.slug)
  })

  it('are unique within a language, not across languages', async () => {
    const first = await subject(tag('unique'))
    const second = await subject(tag('other'))
    // The same slug in another language is fine.
    await payload.update({
      collection: 'subjects',
      id: second.id,
      locale: 'en',
      data: { name: 'Other', slug: first.slug },
    })
    await expect(
      payload.update({
        collection: 'subjects',
        id: second.id,
        locale: 'fr',
        data: { slug: first.slug },
      }),
    ).rejects.toThrow()
  })
})

describe('published languages', () => {
  it('refuse a language whose required fields are empty, then accept it once filled', async () => {
    const doc = await subject(tag('publish'))
    await expect(
      payload.update({
        collection: 'subjects',
        id: doc.id,
        locale: 'fr',
        data: { publishedLocales: ['fr', 'ar'] },
      }),
    ).rejects.toThrow(/العربية|Arabe|Arabic/)

    await payload.update({
      collection: 'subjects',
      id: doc.id,
      locale: 'ar',
      data: { name: 'القرآن', slug: `quran-${run}` },
    })
    const published = await payload.update({
      collection: 'subjects',
      id: doc.id,
      locale: 'fr',
      data: { publishedLocales: ['fr', 'ar'] },
    })
    expect(published.publishedLocales).toEqual(['fr', 'ar'])
  })

  it('let a draft through and check on publish', async () => {
    const parent = await subject(tag('drafts'))
    const draft = await course(parent.id, `Brouillon ${run}`, {
      _status: 'draft',
      publishedLocales: ['fr', 'en'],
    })
    expect(draft._status).toBe('draft')
    await expect(
      payload.update({
        collection: 'courses',
        id: draft.id,
        locale: 'fr',
        data: { _status: 'published' },
      }),
    ).rejects.toThrow(/English|Anglais|الإنجليزية/)
  })
})

describe('public reads', () => {
  it('show only published, non-archived courses in the language they are published in', async () => {
    const parent = await subject(tag('reads'))
    const live = await course(parent.id, `Visible ${run}`)
    await course(parent.id, `Caché ${run}`, { _status: 'draft' })
    await course(parent.id, `Archivé ${run}`, { archived: true })

    const fr = await listCourses(payload, 'fr', { subject: parent.id })
    expect(fr.map((doc) => doc.id)).toEqual([live.id])
    expect(await listCourses(payload, 'ar', { subject: parent.id })).toEqual([])
  })

  it('keep drafts out of the public API', async () => {
    const parent = await subject(tag('api'))
    const hidden = await course(parent.id, `Secret ${run}`, { _status: 'draft' })
    const anonymous = await payload.find({
      collection: 'courses',
      where: { id: { equals: hidden.id } },
      overrideAccess: false,
    })
    expect(anonymous.docs).toEqual([])
  })

  it('find an archived course by its slug, so its address can move to the subject', async () => {
    const parent = await subject(tag('archived'))
    const old = await course(parent.id, `Ancien ${run}`, { archived: true })
    const live = await course(parent.id, `Actuel ${run}`)

    expect((await findArchivedCourse(payload, 'fr', old.slug!))?.id).toBe(old.id)
    expect(await findArchivedCourse(payload, 'fr', live.slug!)).toBeNull()
    expect(await findArchivedCourse(payload, 'ar', old.slug!)).toBeNull()
  })

  it('give the course address in each published language only', async () => {
    const parent = await subject(tag('langs'))
    await payload.update({
      collection: 'subjects',
      id: parent.id,
      locale: 'en',
      data: { name: `Subject ${run}`, publishedLocales: ['fr', 'en'] },
    })
    const doc = await course(parent.id, `Langues ${run}`)
    await payload.update({
      collection: 'courses',
      id: doc.id,
      locale: 'en',
      data: {
        title: `Languages ${run}`,
        summary: 'For adult beginners.',
        publishedLocales: ['fr', 'en'],
      },
    })

    const slugs = await findCourseSlugs(payload, doc.id, parent.id)
    expect(slugs.fr).toEqual({ subject: parent.slug, slug: doc.slug })
    expect(slugs.en?.slug).toBe(`languages-${run}`)
    expect(slugs.ar).toBeUndefined()
  })
})

describe('teacher qualifications', () => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==',
    'base64',
  )

  async function teacher(qualifications: unknown[]) {
    const doc = await payload.create({
      collection: 'teachers',
      locale: 'fr',
      data: {
        name: `Enseignant ${run}`,
        gender: 'female',
        headline: 'Présentation',
        timezone: 'Europe/Paris',
        publishedLocales: ['fr'],
        qualifications,
      } as never,
    })
    created.push({ collection: 'teachers', id: doc.id })
    return doc
  }

  async function proof() {
    const doc = await payload.create({
      collection: 'private-files',
      data: { kind: 'credentialProof' },
      file: { data: png, mimetype: 'image/png', name: `proof-${run}.png`, size: png.length },
    })
    created.push({ collection: 'private-files', id: doc.id })
    return doc
  }

  it('cannot be ticked verified without a proof', async () => {
    await expect(
      teacher([{ title: 'Ijaza', institution: 'Université', year: 2015, verified: true }]),
    ).rejects.toThrow()
  })

  it('show to visitors only once verified, and never with their proof', async () => {
    const file = await proof()
    const doc = await teacher([
      {
        title: 'Ijaza vérifiée',
        institution: 'Université',
        year: 2015,
        verified: true,
        proof: file.id,
      },
      { title: 'Pas encore vue', institution: 'Ailleurs', year: 2020, verified: false },
    ])

    const visitor = await payload.findByID({
      collection: 'teachers',
      id: doc.id,
      locale: 'fr',
      overrideAccess: false,
    })
    expect(visitor.qualifications?.map((row) => row.title)).toEqual(['Ijaza vérifiée'])
    expect(visitor.qualifications?.[0]).not.toHaveProperty('proof')

    const reviewer = await payload.findByID({
      collection: 'teachers',
      id: doc.id,
      locale: 'fr',
      user: staff,
      overrideAccess: false,
    })
    expect(reviewer.qualifications).toHaveLength(2)
  })
})

describe('coupons', () => {
  it('start switched off, are written in capitals, and are invisible to visitors', async () => {
    const doc = await payload.create({
      collection: 'coupons',
      data: { code: ` bienvenue${run} `, kind: 'percent', discountValue: 10 },
    })
    created.push({ collection: 'coupons', id: doc.id })
    expect(doc.code).toBe(`BIENVENUE${run}`)
    expect(doc.active).toBe(false)

    await expect(
      payload.find({
        collection: 'coupons',
        where: { id: { equals: doc.id } },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    const staffRead = await payload.find({
      collection: 'coupons',
      where: { id: { equals: doc.id } },
      user: staff,
      overrideAccess: false,
    })
    expect(staffRead.docs).toHaveLength(1)
  })

  it('refuse a percentage above 100 and an end before the start', async () => {
    await expect(
      payload.create({
        collection: 'coupons',
        data: { code: `TROP${run}`, kind: 'percent', discountValue: 150 },
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'coupons',
        data: {
          code: `DATES${run}`,
          kind: 'fixed',
          discountValue: 500,
          startsAt: '2027-03-10T00:00:00Z',
          endsAt: '2027-03-01T00:00:00Z',
        },
      }),
    ).rejects.toThrow()
  })
})

describe('contact messages', () => {
  const data = {
    name: 'Amina',
    email: `amina-${run}@example.com`,
    message: 'Bonjour, une question sur les cours.',
    language: 'fr' as const,
    emailStatus: 'pending' as const,
  }

  it('cannot be created or read through the public API, only staff read them', async () => {
    await expect(
      payload.create({ collection: 'contact-messages', data, overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.create({ collection: 'contact-messages', data, user: staff, overrideAccess: false }),
    ).rejects.toThrow()

    const doc = await payload.create({ collection: 'contact-messages', data })
    created.push({ collection: 'contact-messages', id: doc.id })

    await expect(
      payload.find({ collection: 'contact-messages', overrideAccess: false }),
    ).rejects.toThrow()
    const staffRead = await payload.find({
      collection: 'contact-messages',
      where: { id: { equals: doc.id } },
      user: staff,
      overrideAccess: false,
    })
    expect(staffRead.docs).toHaveLength(1)
  })

  it('cannot be changed by anyone through the API, so the log of messages stays true', async () => {
    const doc = await payload.create({ collection: 'contact-messages', data })
    created.push({ collection: 'contact-messages', id: doc.id })
    await expect(
      payload.update({
        collection: 'contact-messages',
        id: doc.id,
        data: { message: 'changé' },
        user: staff,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })
})

describe('legal pages', () => {
  it('start from the draft text of each language, with a version number', async () => {
    for (const locale of ['fr', 'ar', 'en'] as const) {
      const legal = await payload.findGlobal({ slug: 'legal', locale, fallbackLocale: false })
      expect(legal.terms?.version).toBe(1)
      expect(legal.terms?.sections?.length).toBeGreaterThan(5)
      expect(legal.privacy?.title).toBeTruthy()
    }
  })

  it('are readable by visitors and changeable by staff only', async () => {
    const read = await payload.findGlobal({ slug: 'legal', overrideAccess: false })
    expect(read.privacy?.title).toBeTruthy()
    await expect(
      payload.updateGlobal({
        slug: 'legal',
        data: { terms: { version: 2 } },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('refuse a version that is not a whole number', async () => {
    await expect(
      payload.updateGlobal({
        slug: 'legal',
        data: { terms: { version: 1.5 } },
        user: staff,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })
})

describe('blog posts', () => {
  let counter = 0
  async function author() {
    const doc = await payload.create({
      collection: 'teachers',
      locale: 'fr',
      data: {
        name: `Auteur ${run} ${++counter}`,
        gender: 'male',
        headline: 'Présentation',
        timezone: 'Europe/Paris',
        publishedLocales: ['fr'],
      } as never,
    })
    created.push({ collection: 'teachers', id: doc.id })
    return doc
  }

  async function post(authorId: string, extra: Record<string, unknown> = {}) {
    const doc = await payload.create({
      collection: 'posts',
      locale: 'fr',
      data: {
        title: `Article ${run} ${++counter}`,
        excerpt: 'La réponse courte.',
        category: 'method',
        author: authorId,
        body: outline([{ heading: 'Par où commencer', text: 'Un paragraphe.' }], 'ltr'),
        publishedAt: '2027-01-10T00:00:00.000Z',
        publishedLocales: ['fr'],
        _status: 'published',
        ...extra,
      } as never,
    })
    created.push({ collection: 'posts', id: doc.id })
    return doc
  }

  it('show in the language they are published in, and in no other', async () => {
    const writer = await author()
    const doc = await post(writer.id)
    const inFrench = await listPostsFor('fr', doc.slug!)
    const inArabic = await listPostsFor('ar', doc.slug!)
    const inEnglish = await listPostsFor('en', doc.slug!)
    expect(inFrench).toHaveLength(1)
    expect(inArabic).toHaveLength(0)
    expect(inEnglish).toHaveLength(0)
  })

  it('keep the update date the author chose, whatever is saved later', async () => {
    const writer = await author()
    const doc = await post(writer.id, { contentUpdatedAt: '2027-02-01T00:00:00.000Z' })
    const saved = await payload.update({
      collection: 'posts',
      id: doc.id,
      locale: 'fr',
      data: { excerpt: 'Une autre réponse courte.' },
    })
    expect(saved.contentUpdatedAt?.slice(0, 10)).toBe('2027-02-01')
    const untouched = await post(writer.id, { title: `Sans date ${run}` })
    const resaved = await payload.update({
      collection: 'posts',
      id: untouched.id,
      locale: 'fr',
      data: { excerpt: 'Encore une.' },
    })
    expect(resaved.contentUpdatedAt ?? null).toBeNull()
  })

  it('do not show a draft to visitors', async () => {
    const writer = await author()
    const doc = await post(writer.id, { title: `Brouillon ${run}`, _status: 'draft' })
    expect(await listPostsFor('fr', doc.slug!)).toHaveLength(0)
  })
})

async function listPostsFor(locale: 'fr' | 'ar' | 'en', slug: string) {
  const { docs } = await listPosts(payload, locale, { limit: 100 })
  return docs.filter((post) => post.slug === slug)
}

describe('newsletter subscribers', () => {
  const email = `lecteur-${run}@example.com`
  const data = {
    email,
    status: 'pending' as const,
    language: 'fr' as const,
    consentText: 'J’accepte de recevoir la lettre.',
    consentAt: '2027-03-01T10:00:00.000Z',
  }

  it('cannot be created, read or changed through the public API', async () => {
    await expect(
      payload.create({ collection: 'newsletter-subscribers', data, overrideAccess: false }),
    ).rejects.toThrow()
    const doc = await payload.create({ collection: 'newsletter-subscribers', data })
    created.push({ collection: 'newsletter-subscribers', id: doc.id })
    await expect(
      payload.find({ collection: 'newsletter-subscribers', overrideAccess: false }),
    ).rejects.toThrow()
    await expect(
      payload.update({
        collection: 'newsletter-subscribers',
        id: doc.id,
        data: { status: 'confirmed' },
        user: staff,
        overrideAccess: false,
      }),
    ).rejects.toThrow()
    const staffRead = await payload.find({
      collection: 'newsletter-subscribers',
      where: { id: { equals: doc.id } },
      user: staff,
      overrideAccess: false,
    })
    expect(staffRead.docs).toHaveLength(1)
  })

  it('keeps one row per address', async () => {
    await expect(payload.create({ collection: 'newsletter-subscribers', data })).rejects.toThrow()
  })
})

describe('redirects on slug change', () => {
  it('send the old address to the new one, without chains or loops', async () => {
    const parent = await subject(tag('redir'))
    const doc = await course(parent.id, `Tajwid ${run}`)
    const path = (slug: string) => `/cours/${parent.slug}/${slug}`
    const first = doc.slug!

    await payload.update({
      collection: 'courses',
      id: doc.id,
      locale: 'fr',
      data: { slug: `tajwid-2-${run}`, _status: 'published' },
    })
    expect(await redirectFrom(path(first))).toBe(path(`tajwid-2-${run}`))

    await payload.update({
      collection: 'courses',
      id: doc.id,
      locale: 'fr',
      data: { slug: `tajwid-3-${run}`, _status: 'published' },
    })
    // The first address now goes straight to the latest one.
    expect(await redirectFrom(path(first))).toBe(path(`tajwid-3-${run}`))
    expect(await redirectFrom(path(`tajwid-2-${run}`))).toBe(path(`tajwid-3-${run}`))

    // Back to the first slug: no redirect away from the live address.
    await payload.update({
      collection: 'courses',
      id: doc.id,
      locale: 'fr',
      data: { slug: first, _status: 'published' },
    })
    expect(await redirectFrom(path(first))).toBeNull()
    expect(await redirectFrom(path(`tajwid-3-${run}`))).toBe(path(first))
  })

  it('wait for a draft slug to be published', async () => {
    const parent = await subject(tag('draftslug'))
    const doc = await course(parent.id, `Nahw ${run}`)
    const old = `/cours/${parent.slug}/${doc.slug}`
    await payload.update({
      collection: 'courses',
      id: doc.id,
      locale: 'fr',
      draft: true,
      data: { slug: `nahw-draft-${run}`, _status: 'draft' },
    })
    expect(await redirectFrom(old)).toBeNull()
    await payload.update({
      collection: 'courses',
      id: doc.id,
      locale: 'fr',
      data: { _status: 'published' },
    })
    expect(await redirectFrom(old)).toBe(`/cours/${parent.slug}/nahw-draft-${run}`)
  })

  it('move every course when its subject changes address', async () => {
    const parent = await subject(tag('moving'))
    const doc = await course(parent.id, `Lecture ${run}`)
    await payload.update({
      collection: 'subjects',
      id: parent.id,
      locale: 'fr',
      data: { slug: `nouvelle-matiere-${run}` },
    })
    expect(await redirectFrom(`/cours/${parent.slug}`)).toBe(`/cours/nouvelle-matiere-${run}`)
    expect(await redirectFrom(`/cours/${parent.slug}/${doc.slug}`)).toBe(
      `/cours/nouvelle-matiere-${run}/${doc.slug}`,
    )
  })
})

describe('testimonials', () => {
  it('cannot be published without consent, and stay hidden from visitors', async () => {
    const data = {
      name: 'Sarah B.',
      relation: 'parent',
      quote: 'Merci',
      source: 'whatsapp',
    } as const
    await expect(
      payload.create({
        collection: 'testimonials',
        locale: 'fr',
        data: { ...data, publishedLocales: ['fr'] },
      }),
    ).rejects.toThrow()

    const pending = await payload.create({ collection: 'testimonials', locale: 'fr', data })
    created.push({ collection: 'testimonials', id: pending.id })
    const anonymous = await payload.find({
      collection: 'testimonials',
      where: { id: { equals: pending.id } },
      overrideAccess: false,
    })
    expect(anonymous.docs).toEqual([])
    expect((await listTestimonials(payload, 'fr')).some((doc) => doc.id === pending.id)).toBe(false)
  })
})

describe('letters', () => {
  it('are the 28 letters, editable but never added or removed', async () => {
    const letters = await listLetters(payload, 'fr')
    expect(letters).toHaveLength(28)
    expect(letters.map((letter) => letter.glyph).join('')).toBe('ابتثجحخدذرزسشصضطظعغفقكلمنهوي')
    // Names are corrected in the panel after the teacher's review: only check they are there.
    expect(letters.every((letter) => letter.name.trim() !== '')).toBe(true)

    // English falls back to French until an English text is written: never an empty ring.
    const en = await listLetters(payload, 'en')
    expect(en.every((letter) => Boolean(letter.name && letter.articulation))).toBe(true)

    const asStaff = { overrideAccess: false, user: staff } as const
    await expect(
      payload.create({
        collection: 'letters',
        data: { order: 29, glyph: 'ء', name: 'hamza' },
        ...asStaff,
      }),
    ).rejects.toThrow()
    await expect(
      payload.delete({ collection: 'letters', id: letters[0]!.id, ...asStaff }),
    ).rejects.toThrow()
  })
})

describe('packages', () => {
  it('refuse a price that is not a whole number of cents', async () => {
    await expect(
      payload.create({
        collection: 'packages',
        locale: 'fr',
        data: {
          name: `Forfait ${run}`,
          minutes: 480,
          lessonMinutes: 60,
          validityDays: 60,
          priceCents: 12000.5,
          currency: 'EUR',
          kind: 'individual',
          publishedLocales: ['fr'],
        },
      }),
    ).rejects.toThrow()
  })
})

describe('home page revalidation', () => {
  it('clears one language for a text edit and every language for a shared choice', () => {
    const home = payload.globals.config.find((global) => global.slug === 'home')!
    const before = {
      hero: { title: 'A', lead: 'L' },
      courses: { title: 'C', courses: ['c1'] },
      teacher: { title: 'T', teacher: 't1' },
    }
    const edit = (change: Record<string, unknown>) =>
      onlyLocalizedChanged(home.flattenedFields, { ...before, ...change }, before)
    expect(edit({ hero: { title: 'B', lead: 'L' } })).toBe(true)
    expect(edit({ courses: { title: 'C', courses: ['c2'] } })).toBe(false)
    expect(edit({ teacher: { title: 'T', teacher: 't2' } })).toBe(false)
  })
})
