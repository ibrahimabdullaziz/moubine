import { REST_PATCH } from '@payloadcms/next/routes'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { accountMail } from '@/emails/accountMail'
import config from '@/payload.config'

import { userData } from '../helpers/userData'

const run = Date.now()
const good = 'le-thé-à-la-menthe-42'
const emailFor = (name: string) => `accounts-${name}-${run}@example.com`

let payload: Payload

/** A customer whose address is not confirmed yet, the way the sign-up page makes one. */
async function signUp(name: string) {
  return payload.create({
    collection: 'users',
    data: userData({ email: emailFor(name), password: good, name, _verified: false }),
    overrideAccess: true,
  })
}

/** A customer who already used the confirmation link. */
async function confirmed(name: string) {
  const user = await signUp(name)
  await payload.verifyEmail({ collection: 'users', token: await verificationToken(user.id) })
  return user
}

async function verificationToken(id: string | number) {
  const doc = await payload.findByID({
    collection: 'users',
    id,
    showHiddenFields: true,
    overrideAccess: true,
  })
  return (doc as { _verificationToken?: string })._verificationToken!
}

beforeAll(async () => {
  payload = await getPayload({ config: await config })
  // The first account owns the site: make sure one exists before any test user.
  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs === 0) {
    await payload.create({
      collection: 'users',
      data: userData({ email: emailFor('owner'), password: good, name: 'owner', role: 'owner' }),
    })
  }
})

afterAll(async () => {
  const found = await payload.find({
    collection: 'users',
    where: { email: { like: `-${run}@example.com` } },
    limit: 50,
    overrideAccess: true,
    depth: 0,
  })
  const ids = found.docs.map((user) => user.id)
  await payload.db.deleteMany({ collection: 'students', where: { account: { in: ids } } })
  await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: ids } } })
  await payload.db.deleteMany({ collection: 'users', where: { id: { in: ids } } })
  await payload.destroy()
})

describe('passwords', () => {
  it('refuses a short or a common password on every way in', async () => {
    await expect(
      payload.create({
        collection: 'users',
        data: userData({ email: emailFor('short'), password: 'short-1', name: 'x' }),
      }),
    ).rejects.toThrow(/10/)
    await expect(
      payload.create({
        collection: 'users',
        data: userData({ email: emailFor('common'), password: 'azertyuiop', name: 'x' }),
      }),
    ).rejects.toThrow()
  })
})

describe('confirming the address', () => {
  it('blocks the log-in until the link is used, then lets the person in', async () => {
    const user = await signUp('verify')
    await expect(
      payload.login({ collection: 'users', data: { email: emailFor('verify'), password: good } }),
    ).rejects.toMatchObject({ name: 'UnverifiedEmail' })

    await payload.verifyEmail({ collection: 'users', token: await verificationToken(user.id) })
    const { token } = await payload.login({
      collection: 'users',
      data: { email: emailFor('verify'), password: good },
    })
    expect(token).toBeTruthy()
  })

  it('does not accept a wrong token', async () => {
    await expect(payload.verifyEmail({ collection: 'users', token: 'nope' })).rejects.toThrow()
  })
})

describe('forgotten password', () => {
  it('changes the password with the link, once, and refuses a weak new one', async () => {
    await confirmed('reset')
    const token = await payload.forgotPassword({
      collection: 'users',
      data: { email: emailFor('reset') },
    })
    await expect(
      payload.resetPassword({
        collection: 'users',
        data: { token, password: 'azertyuiop' },
        overrideAccess: true,
      }),
    ).rejects.toThrow()

    await payload.resetPassword({
      collection: 'users',
      data: { token, password: 'un-autre-mot-de-passe-77' },
      overrideAccess: true,
    })
    await expect(
      payload.login({ collection: 'users', data: { email: emailFor('reset'), password: good } }),
    ).rejects.toThrow()
    const ok = await payload.login({
      collection: 'users',
      data: { email: emailFor('reset'), password: 'un-autre-mot-de-passe-77' },
    })
    expect(ok.token).toBeTruthy()
    // The same link cannot be used twice.
    await expect(
      payload.resetPassword({
        collection: 'users',
        data: { token, password: 'encore-un-autre-mot-88' },
        overrideAccess: true,
      }),
    ).rejects.toThrow()
  })
})

describe('what a customer cannot change about themselves', () => {
  it('ignores a request to confirm their own number or rewrite their consents', async () => {
    const user = await signUp('self')
    await payload.verifyEmail({ collection: 'users', token: await verificationToken(user.id) })
    const { token } = await payload.login({
      collection: 'users',
      data: { email: emailFor('self'), password: good },
    })
    const response = await REST_PATCH(await config)(
      new Request(`http://localhost:3000/api/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `JWT ${token}` },
        body: JSON.stringify({
          whatsappVerified: true,
          consents: { marketingConsentAt: new Date().toISOString() },
        }),
      }),
      { params: Promise.resolve({ slug: ['users', String(user.id)] }) },
    )
    expect(response.status).toBeLessThan(500)
    const after = await payload.findByID({ collection: 'users', id: user.id, overrideAccess: true })
    expect(after.whatsappVerified).toBeFalsy()
    expect(after.consents?.marketingConsentAt ?? null).toBeNull()
  })
})

describe('the e-mails', () => {
  it('link to a page of the site in the language the person chose', () => {
    const mail = accountMail('verify', { preferredLanguage: 'ar' }, 'a b')
    expect(mail.html).toContain('/ar/account/verify?token=a%20b')
    expect(mail.html).toContain('dir="rtl"')
    expect(accountMail('reset', { preferredLanguage: 'fr' }, 't').html).toContain(
      '/compte/nouveau-mot-de-passe?token=t',
    )
    expect(accountMail('reset', null, 't').subject).toBeTruthy()
  })
})
