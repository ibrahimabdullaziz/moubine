import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import ar from '../../messages/ar.json'
import fr from '../../messages/fr.json'
import config from '../../src/payload.config'
import { userData } from '../helpers/userData'

const password = 'e2e-account-password-123'
const mine = { email: 'acct-e2e-a@example.com', name: 'Amal Test' }
const other = { email: 'acct-e2e-b@example.com', name: 'Bilal Test' }
const signedUp = 'acct-e2e-new@example.com'
const emails = [mine.email, other.email, signedUp]
const t = fr.Account

async function clean() {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { in: emails } },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })
  const ids = docs.map((doc) => doc.id)
  if (!ids.length) return
  await payload.db.deleteMany({ collection: 'students', where: { account: { in: ids } } })
  await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: ids } } })
  await payload.db.deleteMany({ collection: 'users', where: { id: { in: ids } } })
}

test.describe.configure({ mode: 'serial' })

test.describe('accounts', () => {
  test.beforeAll(async () => {
    await clean()
    const payload = await getPayload({ config })
    // The first account owns the site; the other e2e files have made one, but make sure.
    const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
    if (totalDocs === 0) {
      await payload.create({
        collection: 'users',
        data: userData({ email: 'acct-e2e-owner@example.com', password, name: 'o', role: 'owner' }),
      })
    }
    for (const person of [mine, other]) {
      await payload.create({ collection: 'users', data: userData({ ...person, password }) })
    }
    const account = await payload.find({
      collection: 'users',
      where: { email: { equals: other.email } },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'students',
      data: {
        account: account.docs[0]!.id,
        displayName: 'Secret Kid',
        isChild: true,
        birthYear: 2016,
      },
      overrideAccess: true,
    })
  })

  test.afterAll(async () => {
    await clean()
  })

  test('a visitor who is not signed in sees the log-in form at /compte, with no redirect, and it is not indexed', async ({
    page,
  }) => {
    const response = await page.goto('/compte')
    expect(response?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.login.title)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  })

  test('a wrong password gives one message that does not say whether the address exists', async ({
    page,
  }) => {
    for (const email of [mine.email, 'nobody@example.com']) {
      await page.goto('/compte/connexion')
      await page.getByLabel(t.login.email).fill(email)
      await page.getByLabel(t.login.password).fill('not-the-password-1')
      await page.getByRole('button', { name: t.login.submit }).click()
      await expect(page.locator('main [role=alert]')).toHaveText(t.login.errors.credentials)
    }
  })

  test('sign-up names what to fix, keeps what was typed, and answers the same for a known address', async ({
    page,
  }) => {
    await page.goto('/compte/inscription')
    await page.getByLabel(t.register.name, { exact: true }).fill('Nora Test')
    await page.getByLabel(t.register.email, { exact: true }).fill(signedUp)
    await page.getByLabel(t.register.password, { exact: true }).fill('azertyuiop')
    await page.getByRole('button', { name: t.register.submit }).click()
    await expect(page.getByText(t.register.errors.common)).toBeVisible()
    await expect(page.getByText(t.register.errors.whatsapp)).toBeVisible()
    await expect(page.getByText(t.register.errors.adult)).toBeVisible()
    await expect(page.getByLabel(t.register.name, { exact: true })).toHaveValue('Nora Test')

    await page.getByLabel(t.register.password, { exact: true }).fill(password)
    await page.getByLabel(t.register.whatsapp).fill('6 12 34 56 78')
    await page.getByLabel(t.register.adult).check()
    await page.getByLabel(t.register.consent).check()
    await page.getByRole('button', { name: t.register.submit }).click()
    await expect(page.getByRole('heading', { name: t.register.done.title })).toBeVisible()

    const payload = await getPayload({ config })
    const made = await payload.find({
      collection: 'users',
      where: { email: { equals: signedUp } },
      overrideAccess: true,
      showHiddenFields: true,
    })
    const user = made.docs[0]!
    expect(user.role).toBe('customer')
    expect(user.whatsapp).toBe('+33612345678')
    expect(user.consents?.whatsappConsentText).toBe(t.register.consent)
    expect(user.consents?.marketingConsentAt ?? null).toBeNull()
    expect(user.consents?.adultConfirmedAt).toBeTruthy()
    expect(user._verified).toBeFalsy()

    // Not confirmed yet: the log-in says so.
    await page.goto('/compte/connexion')
    await page.getByLabel(t.login.email).fill(signedUp)
    await page.getByLabel(t.login.password).fill(password)
    await page.getByRole('button', { name: t.login.submit }).click()
    await expect(page.locator('main [role=alert]')).toHaveText(t.login.errors.unverified)

    // A second sign-up with the same address looks the same.
    await page.goto('/compte/inscription')
    await page.getByLabel(t.register.name, { exact: true }).fill('Nora Again')
    await page.getByLabel(t.register.email, { exact: true }).fill(signedUp)
    await page.getByLabel(t.register.password, { exact: true }).fill(password)
    await page.getByLabel(t.register.whatsapp).fill('6 12 34 56 78')
    await page.getByLabel(t.register.adult).check()
    await page.getByLabel(t.register.consent).check()
    await page.getByRole('button', { name: t.register.submit }).click()
    await expect(page.getByRole('heading', { name: t.register.done.title })).toBeVisible()
  })

  test('the reset page answers the same for an unknown address', async ({ page }) => {
    await page.goto('/compte/mot-de-passe-oublie')
    await page.getByLabel(t.forgot.email).fill('nobody-at-all@example.com')
    await page.getByRole('button', { name: t.forgot.submit }).click()
    await expect(page.getByRole('heading', { name: t.forgot.done.title })).toBeVisible()
    // A link that does not work shows the form only; the wrong token is told after sending.
    await page.goto('/compte/nouveau-mot-de-passe?token=nope')
    await page.getByLabel(t.reset.password).fill('a-new-long-password-1')
    await page.getByRole('button', { name: t.reset.submit }).click()
    await expect(page.getByRole('heading', { name: t.reset.bad.title })).toBeVisible()
  })

  test('a signed-in parent adds a profile for themselves and one for a child, and archives one', async ({
    page,
  }) => {
    await page.goto('/compte/connexion')
    await page.getByLabel(t.login.email).fill(mine.email)
    await page.getByLabel(t.login.password).fill(password)
    await page.getByRole('button', { name: t.login.submit }).click()
    await expect(page).toHaveURL(/\/compte$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Bonjour ${mine.name}`)
    await expect(page.getByRole('heading', { name: t.home.first.title })).toBeVisible()
    // Another account's profile is nowhere in the page.
    await expect(page.getByText('Secret Kid')).toHaveCount(0)

    await page.getByLabel(t.student.displayName).fill('Amal')
    await page.getByRole('button', { name: t.student.save }).click()
    await expect(page.getByRole('heading', { name: t.home.students })).toBeVisible()

    await page.getByText(t.student.add, { exact: true }).click()
    const add = page.locator('details', { hasText: t.student.add }).last()
    await add.getByText(t.student.whoChild).click()
    await add.getByLabel(t.student.displayName).fill('Yanis')
    await add.getByLabel(t.student.birthYear).fill('1980')
    await add.getByRole('button', { name: t.student.save }).click()
    await expect(add.getByText(t.student.errors.birthYear)).toBeVisible()
    await expect(add.getByText(t.student.errors.guardian)).toBeVisible()
    await add.getByLabel(t.student.birthYear).fill(String(new Date().getFullYear() - 9))
    await add.getByLabel(t.student.guardian).check()
    await add.getByRole('button', { name: t.student.save }).click()
    await expect(page.getByText('Yanis', { exact: true })).toBeVisible()

    await page.getByText(t.student.edit).first().click()
    await page.getByRole('button', { name: t.student.archive }).first().click()
    await expect(page.getByRole('heading', { name: t.home.archived })).toBeVisible()
  })

  test('archiving another account’s profile answers 404 and changes nothing', async ({ page }) => {
    await page.goto('/compte/connexion')
    await page.getByLabel(t.login.email).fill(mine.email)
    await page.getByLabel(t.login.password).fill(password)
    await page.getByRole('button', { name: t.login.submit }).click()
    await expect(page).toHaveURL(/\/compte$/)

    const payload = await getPayload({ config })
    const kid = (
      await payload.find({
        collection: 'students',
        where: { displayName: { equals: 'Secret Kid' } },
        overrideAccess: true,
      })
    ).docs[0]!
    // Point one of my own forms at their profile: the server must not care about the form.
    await page.getByText(t.student.edit).first().click()
    await page
      .locator('form:has(input[name=id])')
      .filter({ has: page.getByRole('button', { name: t.student.archive }) })
      .locator('input[name=id]')
      .evaluate((input, id) => ((input as HTMLInputElement).value = id), String(kid.id))
    await page.getByRole('button', { name: t.student.archive }).first().click()
    await expect(page.getByText(fr.NotFound.title)).toBeVisible()
    const after = await payload.findByID({
      collection: 'students',
      id: kid.id,
      overrideAccess: true,
    })
    expect(after.archived).toBeFalsy()
  })

  test('settings save the language, and log-out of every device ends the session', async ({
    page,
  }) => {
    await page.goto('/compte/connexion')
    await page.getByLabel(t.login.email).fill(mine.email)
    await page.getByLabel(t.login.password).fill(password)
    await page.getByRole('button', { name: t.login.submit }).click()
    await expect(page).toHaveURL(/\/compte$/)
    await page.goto('/compte/reglages')
    await page.getByLabel(t.settings.language).selectOption('ar')
    await page.getByRole('button', { name: t.settings.save }).click()
    await expect(page.getByText(t.settings.saved)).toBeVisible()
    await page.getByRole('button', { name: t.settings.logoutAll }).click()
    await expect(page).toHaveURL(/\/compte\/connexion$/)
    await page.goto('/compte')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(t.login.title)
  })

  test('the Arabic log-in page is right to left, with its own texts', async ({ page }) => {
    await page.goto('/ar/account/login')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.Account.login.title)
  })
})
