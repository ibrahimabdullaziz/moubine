import { expect, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin panel', () => {
  test.beforeAll(async () => {
    await seedTestUser()
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('an admin can log in and open the users list', async ({ page }) => {
    await login({ page, user: testUser })
    await page.goto('/admin/collections/users')
    await expect(page.getByRole('heading', { name: 'Users', level: 1 })).toBeVisible()
  })
})
