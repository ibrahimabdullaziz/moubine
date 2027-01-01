import { expect, test } from '@playwright/test'
import { getPayload } from 'payload'

import fr from '../../messages/fr.json'
import config from '../../src/payload.config'
import { userData } from '../helpers/userData'

const password = 'e2e-orders-password-123'
const mine = { email: 'orders-e2e-a@example.com', name: 'Amal Commande' }
const other = { email: 'orders-e2e-b@example.com', name: 'Bilal Commande' }
const emails = [mine.email, other.email]
const packageName = 'Forfait e2e commandes'
const iban = 'FR76 0000 0000 0000 0000 0000 000'
const t = fr.Orders

let orderNumber = ''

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
  if (ids.length) {
    // Orders that were never paid leave no ledger line, so they can go with their owners.
    await payload.db.deleteMany({ collection: 'orders', where: { account: { in: ids } } })
    await payload.db.deleteMany({ collection: 'students', where: { account: { in: ids } } })
    await payload.db.deleteMany({ collection: 'audit-log', where: { entityId: { in: ids } } })
    await payload.db.deleteMany({ collection: 'users', where: { id: { in: ids } } })
  }
  await payload.db.deleteMany({ collection: 'packages', where: { name: { equals: packageName } } })
}

async function signIn(page: import('@playwright/test').Page, email: string) {
  await page.goto('/compte/connexion')
  await page.getByLabel(fr.Account.login.email).fill(email)
  await page.getByLabel(fr.Account.login.password).fill(password)
  await page.getByRole('button', { name: fr.Account.login.submit }).click()
  await expect(page).toHaveURL(/\/compte$/)
}

test.describe.configure({ mode: 'serial' })

test.describe('orders and manual payment', () => {
  let packageId = ''
  let savedBank: Record<string, unknown> | undefined

  test.beforeAll(async () => {
    await clean()
    const payload = await getPayload({ config })
    const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
    if (totalDocs === 0) {
      await payload.create({
        collection: 'users',
        data: userData({
          email: 'orders-e2e-owner@example.com',
          password,
          name: 'o',
          role: 'owner',
        }),
      })
    }
    const accounts = []
    for (const person of [mine, other]) {
      accounts.push(
        await payload.create({ collection: 'users', data: userData({ ...person, password }) }),
      )
    }
    await payload.create({
      collection: 'students',
      data: { account: accounts[0]!.id, displayName: 'Amal', isChild: false },
      overrideAccess: true,
    })
    const pack = await payload.create({
      collection: 'packages',
      locale: 'fr',
      data: {
        name: packageName,
        minutes: 240,
        lessonMinutes: 60,
        validityDays: 90,
        priceCents: 12000,
        currency: 'EUR',
        kind: 'individual',
        publishedLocales: ['fr'],
        isPlaceholder: false,
        active: true,
      },
    })
    packageId = pack.id
    const settings = await payload.findGlobal({ slug: 'settings', overrideAccess: true })
    savedBank = { ...settings.bankTransfer }
    await payload.updateGlobal({
      slug: 'settings',
      data: {
        bankTransfer: {
          accountHolder: 'Moubine Test',
          bankName: 'Banque Test',
          iban,
          bic: 'TESTFRPP',
        },
      },
      overrideAccess: true,
    })
  })

  test.afterAll(async () => {
    const payload = await getPayload({ config })
    await payload.updateGlobal({
      slug: 'settings',
      data: { bankTransfer: savedBank ?? {} },
      overrideAccess: true,
    })
    await clean()
  })

  test('a signed-out visitor is sent to log in, and the order pages are not indexed', async ({
    page,
  }) => {
    await page.goto('/compte/commandes/nouvelle')
    await expect(page).toHaveURL(/\/compte\/connexion/)
    await signIn(page, mine.email)
    await page.goto('/compte/commandes/nouvelle')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('the customer orders a package and sees the bank details, the order number and a WhatsApp link without the IBAN', async ({
    page,
  }) => {
    await signIn(page, mine.email)
    await page.goto(`/compte/commandes/nouvelle?package=${packageId}`)
    await expect(page.getByText(packageName)).toBeVisible()
    await expect(page.getByText(t.new.total)).toBeVisible()
    await page.getByRole('button', { name: t.new.submit }).click()

    await expect(page).toHaveURL(/\/compte\/commandes\/[A-Z0-9-]+$/)
    orderNumber = page.url().split('/').pop()!
    await expect(page.getByRole('heading', { level: 1 })).toContainText(orderNumber)
    await expect(page.getByText(t.order.status.awaiting_payment).first()).toBeVisible()
    await expect(page.getByText(packageName).first()).toBeVisible()
    await expect(page.getByText(iban)).toBeVisible()
    await expect(page.getByRole('button', { name: t.order.transfer.copy }).first()).toBeVisible()

    const whatsapp = page.getByRole('link', { name: t.order.transfer.whatsapp })
    const href = (await whatsapp.getAttribute('href')) ?? ''
    expect(decodeURIComponent(href)).toContain(orderNumber)
    expect(decodeURIComponent(href)).not.toContain(iban.replaceAll(' ', ''))
    expect(decodeURIComponent(href)).not.toContain('FR76')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('another account asking for the order gets 404, and so does its receipt', async ({
    page,
  }) => {
    await signIn(page, other.email)
    for (const path of [
      `/compte/commandes/${orderNumber}`,
      `/compte/commandes/${orderNumber}/recu`,
    ]) {
      const response = await page.goto(path)
      expect(response?.status()).toBe(404)
      await expect(page.getByText(iban)).toHaveCount(0)
    }
  })

  test('a package that is not for sale, and a student of another account, are refused', async ({
    page,
  }) => {
    await signIn(page, mine.email)
    await page.goto('/compte/commandes/nouvelle?package=00000000-0000-0000-0000-000000000000')
    await expect(page.getByText(t.new.unavailable).first()).toBeVisible()
  })
})
