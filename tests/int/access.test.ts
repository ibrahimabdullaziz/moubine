import { REST_GET, REST_PATCH, REST_POST } from '@payloadcms/next/routes'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { canUseAdmin } from '@/access'
import { payloadAs } from '@/access/payloadAs'
import config from '@/payload.config'
import type { User } from '@/payload-types'

import { userData } from '../helpers/userData'

const run = Date.now()
const password = 'int-access-password-123'
const emailFor = (name: string) => `access-${name}-${run}@example.com`

let payload: Payload
const users = {} as Record<'owner' | 'staff' | 'teacher' | 'customer' | 'other', User>
const tokens = {} as Record<keyof typeof users, string>

/** Calls the same handlers as /api/[...slug] in the app. */
async function rest(
  method: 'GET' | 'POST' | 'PATCH',
  path: string,
  options: { token?: string; body?: unknown } = {},
) {
  const url = new URL(`http://localhost:3000/api/${path}`)
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (options.token) headers.set('Authorization', `JWT ${options.token}`)
  const request = new Request(url, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const handler = { GET: REST_GET, POST: REST_POST, PATCH: REST_PATCH }[method](config)
  const slug = url.pathname.replace('/api/', '').split('/')
  return handler(request, { params: Promise.resolve({ slug }) })
}

async function createUser(key: keyof typeof users, role: User['role']) {
  users[key] = await payload.create({
    collection: 'users',
    data: userData({ email: emailFor(key), password, name: key, role }),
  })
  const { token } = await payload.login({
    collection: 'users',
    data: { email: emailFor(key), password },
  })
  tokens[key] = token!
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  // The owner first, so the "first account owns the site" rule never fires on a test user.
  await createUser('owner', 'owner')
  await createUser('staff', 'staff')
  await createUser('teacher', 'teacher')
  await createUser('customer', 'customer')
  await createUser('other', 'customer')
})

afterAll(async () => {
  const ids = Object.values(users).map((user) => user.id)
  await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: ids } } })
  await payload.db.deleteMany({
    collection: 'users',
    where: { email: { like: `-${run}@example.com` } },
  })
  await payload.destroy()
})

describe('public sign-up', () => {
  it('turns a sign-up asking for role "owner" into a customer', async () => {
    const response = await rest('POST', 'users', {
      body: {
        email: emailFor('signup'),
        password,
        name: 'Signup',
        role: 'owner',
        status: 'active',
        _verified: true,
      },
    })
    expect(response.status).toBe(201)
    const { doc } = await response.json()
    expect(doc.role).toBe('customer')
  })

  it('asks a new account to verify its email, even if the sign-up claimed it was', async () => {
    await expect(
      payload.login({ collection: 'users', data: { email: emailFor('signup'), password } }),
    ).rejects.toThrow()
  })
})

describe('reading users over REST', () => {
  it('shows a customer only their own account', async () => {
    const response = await rest('GET', 'users', { token: tokens.customer })
    const body = await response.json()
    expect(body.docs.map((doc: User) => doc.id)).toEqual([users.customer.id])
  })

  it('answers 404 when a customer asks for someone else', async () => {
    const response = await rest('GET', `users/${users.other.id}`, { token: tokens.customer })
    expect(response.status).toBe(404)
  })

  it('shows anonymous visitors nothing', async () => {
    const response = await rest('GET', 'users')
    expect(response.status).toBe(403)
  })
})

describe('roles', () => {
  it('ignores a customer giving themselves a role', async () => {
    const response = await rest('PATCH', `users/${users.customer.id}`, {
      token: tokens.customer,
      body: { role: 'owner', name: 'Still customer' },
    })
    expect(response.status).toBe(200)
    const { doc } = await response.json()
    expect(doc.role).toBe('customer')
    expect(doc.name).toBe('Still customer')
  })

  it('ignores staff changing a role', async () => {
    const response = await rest('PATCH', `users/${users.customer.id}`, {
      token: tokens.staff,
      body: { role: 'staff' },
    })
    const { doc } = await response.json()
    expect(doc.role).toBe('customer')
  })

  it('stops staff from editing the owner', async () => {
    const response = await rest('PATCH', `users/${users.owner.id}`, {
      token: tokens.staff,
      body: { email: emailFor('hijack') },
    })
    expect([403, 404]).toContain(response.status)
    const owner = await payload.findByID({ collection: 'users', id: users.owner.id })
    expect(owner.email).toBe(emailFor('owner'))
  })

  it('lets the owner change a role and records it in the audit log', async () => {
    const response = await rest('PATCH', `users/${users.other.id}`, {
      token: tokens.owner,
      body: { role: 'teacher' },
    })
    const { doc } = await response.json()
    expect(doc.role).toBe('teacher')

    const asOwner = payloadAs(payload, users.owner)
    const log = await asOwner.find({
      collection: 'audit-log',
      where: { entityId: { equals: users.other.id } },
    })
    expect(log.docs[0]).toMatchObject({
      action: 'user.role_changed',
      actorRole: 'owner',
      changes: { role: { from: 'customer', to: 'teacher' } },
    })
  })

  it('keeps the audit log away from staff', async () => {
    const response = await rest('GET', 'audit-log', { token: tokens.staff })
    expect(response.status).toBe(403)
  })

  it('refuses to demote the last owner', async () => {
    const owners = await payload.count({
      collection: 'users',
      where: { role: { equals: 'owner' } },
    })
    // Needs a database where the test owner is the only owner, like CI's.
    expect(owners.totalDocs).toBe(1)
    const response = await rest('PATCH', `users/${users.owner.id}`, {
      token: tokens.owner,
      body: { role: 'staff' },
    })
    expect(response.status).toBe(400)
  })
})

describe('admin panel access', () => {
  it.each([
    ['owner', true],
    ['staff', true],
    ['teacher', false],
    ['customer', false],
  ] as const)('%s can use /admin: %s', (key, allowed) => {
    const req = { user: { ...users[key], collection: 'users' } } as Parameters<
      typeof canUseAdmin
    >[0]['req']
    expect(canUseAdmin({ req })).toBe(allowed)
  })
})

describe('suspended accounts', () => {
  it('cannot log in', async () => {
    await payload.update({
      collection: 'users',
      id: users.teacher.id,
      data: { status: 'suspended' },
    })
    await expect(
      payload.login({ collection: 'users', data: { email: emailFor('teacher'), password } }),
    ).rejects.toThrow(/suspend/i)
  })
})

describe('login protection', () => {
  it('locks an account after 5 wrong passwords, even with the right one after', async () => {
    const email = emailFor('lockout')
    await payload.create({
      collection: 'users',
      data: userData({ email, password, name: 'Lockout' }),
    })
    for (let attempt = 0; attempt < 5; attempt++) {
      await expect(
        payload.login({ collection: 'users', data: { email, password: 'wrong-password' } }),
      ).rejects.toThrow()
    }
    await expect(
      payload.login({ collection: 'users', data: { email, password } }),
    ).rejects.toHaveProperty('name', 'LockedAuth')
  })
})

describe('settings', () => {
  it('hides bank details from anonymous visitors', async () => {
    const settings = await payloadAs(payload, null).findGlobal({ slug: 'settings' })
    expect(settings.instituteName).toBe('Moubine Institut')
    expect(settings.bankTransfer).toBeUndefined()
  })

  it('shows bank details to a logged-in customer', async () => {
    const settings = await payloadAs(payload, users.customer).findGlobal({ slug: 'settings' })
    expect(settings.bankTransfer).toBeDefined()
  })

  it('lets only the owner change them', async () => {
    const response = await rest('POST', 'globals/settings', {
      token: tokens.staff,
      body: { whatsappNumber: '+33600000000' },
    })
    expect(response.status).toBe(403)
  })

  it('refuses a phone number that is not E.164', async () => {
    await expect(
      payloadAs(payload, users.owner).updateGlobal({
        slug: 'settings',
        data: { whatsappNumber: '06 12 34 56 78' },
      }),
    ).rejects.toThrow()
  })

  it('keeps WhatsApp templates away from customers', async () => {
    const response = await rest('GET', 'globals/whatsapp-templates', { token: tokens.customer })
    expect(response.status).toBe(403)
  })
})

describe('home page texts', () => {
  it('can be read by anonymous visitors in every language', async () => {
    for (const locale of ['fr', 'ar', 'en'] as const) {
      const home = await payloadAs(payload, null).findGlobal({ slug: 'home', locale, depth: 0 })
      expect(home).toBeDefined()
    }
  })

  it('cannot be changed by a customer or a teacher', async () => {
    for (const key of ['customer', 'teacher'] as const) {
      const response = await rest('POST', 'globals/home', {
        token: tokens[key],
        body: { hero: { title: 'Changed' } },
      })
      expect(response.status).toBe(403)
    }
  })
})

describe('payloadAs', () => {
  it('cannot be switched back to overrideAccess', async () => {
    const result = await payloadAs(payload, users.customer).find({
      collection: 'users',
      overrideAccess: true,
    })
    expect(result.docs.map((doc) => doc.id)).toEqual([users.customer.id])
  })
})

describe('files', () => {
  it('stores an uploaded image in three WebP widths', async () => {
    const image = await sharp({
      create: { width: 2000, height: 1200, channels: 3, background: '#1f5f4a' },
    })
      .png()
      .toBuffer()

    const media = await payloadAs(payload, users.staff).create({
      collection: 'media',
      data: { alt: 'Test' },
      file: { data: image, mimetype: 'image/png', name: `test-${run}.png`, size: image.length },
    })
    try {
      for (const [name, width] of [
        ['sm', 480],
        ['md', 960],
        ['lg', 1600],
      ] as const) {
        const size = media.sizes?.[name]
        expect(size?.width).toBe(width)
        expect(size?.mimeType).toBe('image/webp')
        expect(size?.filename).toMatch(/\.webp$/)
      }
    } finally {
      await payload.delete({ collection: 'media', id: media.id })
    }
  })

  it('refuses an upload from a customer', async () => {
    const image = await sharp({
      create: { width: 10, height: 10, channels: 3, background: '#000' },
    })
      .png()
      .toBuffer()
    await expect(
      payloadAs(payload, users.customer).create({
        collection: 'media',
        data: { alt: 'Nope' },
        file: { data: image, mimetype: 'image/png', name: `nope-${run}.png`, size: image.length },
      }),
    ).rejects.toThrow()
  })

  it('shows a private file only to its student and the staff', async () => {
    // Payload checks the real content of a file, so this is a real (tiny) PNG.
    const receipt = await sharp({
      create: { width: 20, height: 20, channels: 3, background: '#fff' },
    })
      .png()
      .toBuffer()
    const file = await payloadAs(payload, users.staff).create({
      collection: 'private-files',
      data: { kind: 'receipt', owner: users.customer.id },
      file: {
        data: receipt,
        mimetype: 'image/png',
        name: `receipt-${run}.png`,
        size: receipt.length,
      },
    })
    try {
      const mine = await payloadAs(payload, users.customer).find({ collection: 'private-files' })
      expect(mine.docs.map((doc) => doc.id)).toContain(file.id)

      const response = await rest('GET', `private-files/${file.id}`, { token: tokens.other })
      expect(response.status).toBe(404)

      const anonymous = await rest('GET', `private-files/file/${file.filename}`)
      expect(anonymous.status).toBe(403)
    } finally {
      await payload.delete({ collection: 'private-files', id: file.id })
    }
  })
})
