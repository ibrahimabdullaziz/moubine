import { expect, test } from '@playwright/test'

test('home page renders the institute name', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Moubine Institut/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Moubine Institut')
})
