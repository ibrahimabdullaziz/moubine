import { expect, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUsers, seedTestUsers, testUsers } from '../helpers/seedUser'

// One group, run in order: every test shares the same seeded accounts.
test.describe.configure({ mode: 'serial' })

test.describe('Admin panel and REST access', () => {
  test.beforeAll(async () => {
    await seedTestUsers()
  })

  test.afterAll(async () => {
    await cleanupTestUsers()
  })

  test('the owner can log in and open the users list', async ({ page }) => {
    await login({ page, user: testUsers.owner })
    await page.goto('/admin/collections/users')
    await expect(page.getByRole('heading', { name: 'Users', level: 1 })).toBeVisible()
  })

  for (const role of ['teacher', 'customer'] as const) {
    test(`a ${role} is refused from /admin`, async ({ page }) => {
      const user = testUsers[role]
      await page.goto('/admin/login')
      await page.getByLabel('Email').fill(user.email)
      await page.getByLabel('Password').fill(user.password)
      await page.getByRole('button', { name: 'Login' }).click()
      await page.waitForURL('**/admin/unauthorized')

      await page.goto('/admin/collections/users')
      await expect(page).toHaveURL(/\/admin\/unauthorized/)
      await expect(page.getByRole('heading', { name: 'Users', level: 1 })).toHaveCount(0)
    })
  }

  // From inside a page: Payload only accepts the session cookie with the browser's
  // Origin / Sec-Fetch-Site headers (CSRF protection), so a bare HTTP client would be refused.
  test('a customer listing /api/users sees only their own account', async ({ page }) => {
    const user = testUsers.customer
    await page.goto('/')
    const result = await page.evaluate(async ({ email, password }) => {
      const login = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const list = await fetch('/api/users')
      return { login: login.status, status: list.status, body: await list.json() }
    }, user)

    expect(result.login).toBe(200)
    expect(result.status).toBe(200)
    expect(result.body.docs).toHaveLength(1)
    expect(result.body.docs[0].email).toBe(user.email)
  })

  test('an anonymous visitor listing /api/users is refused', async ({ request }) => {
    const response = await request.get('/api/users')
    expect(response.status()).toBe(403)
  })
})
